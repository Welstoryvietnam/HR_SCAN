import {randomBytes,scryptSync,timingSafeEqual} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {FirestoreRecordStore,StorageError,firestoreConfigured} from './recordStore.js';
import type {HrmSubRole, SystemUserAccount, TrainingAccessRole} from '../src/types.js';
import {Router} from 'express';
import {randomUUID} from 'node:crypto';

export interface Account extends SystemUserAccount {
  passwordHash?:string;
  contactEmail?:string;
  employeeCode?:string;
  department?:string;
  notes?:string;
  phone?:string;
  avatarColor?:string;
  hrmRole?:HrmSubRole;
  trainingRole?:TrainingAccessRole;
  authSource?:string;
}
export function hashPassword(password:string){
  const salt=randomBytes(16).toString('hex');
  return `scrypt:${salt}:${scryptSync(password,salt,64).toString('hex')}`;
}
export function verifyPassword(account:Account,password:string){
  if(account.passwordHash){
    const [format,salt,digest]=account.passwordHash.split(':');
    if(format!=='scrypt'||!salt||!digest||password.length>1000)return false;
    const expected=Buffer.from(digest,'hex'),actual=scryptSync(password,salt,64);
    return expected.length===actual.length&&timingSafeEqual(expected,actual);
  }
  return process.env.HR_ALLOW_LEGACY_TEST_ACCOUNTS==='1'&&process.env.VERCEL_ENV!=='production'&&account.password===password;
}
export function publicAccount(account:Account){
  const {password:_,passwordHash:__,...safe}=account;return safe;
}
export class AccountStore {
  private accounts=new FirestoreRecordStore('hrm_accounts',v=>v);
  private configuration=new FirestoreRecordStore('hrm_auth',v=>v);
  private cached?:{expires:number;accounts:Account[];enabled:boolean};
  private pending?:Promise<{accounts:Account[];enabled:boolean}>;
  invalidate(){this.cached=undefined;}
  async load(fallback:Account[]){
    const isSyntheticTest=process.env.NODE_ENV==='test'||(process.env.FIREBASE_SERVICE_ACCOUNT_JSON||'').includes('test@hrscan.iam.gserviceaccount.com');
    const allowTestFixtures=process.env.HR_ALLOW_LEGACY_TEST_ACCOUNTS==='1'&&process.env.VERCEL_ENV!=='production';
    if(!firestoreConfigured()){if(allowTestFixtures||!isSyntheticTest)return {accounts:fallback,enabled:false};throw new StorageError('Chưa cấu hình Firestore cho tài khoản HRM.');}
    if(this.cached&&this.cached.expires>Date.now())return this.cached;
    if(this.pending)return this.pending;
    this.pending=(async()=>{
      let enabled=false;
      try {enabled=(await this.configuration.get('config')).record.enabled===true;}
      catch(e){
        if(!(e instanceof StorageError&&e.status===404))throw e;
        if(!isSyntheticTest){
          try{await this.configuration.create([{id:'config',enabled:true,updatedAt:new Date().toISOString()}]);enabled=true;}catch{/* ignore */}
        }
      }
      if(!enabled&&!allowTestFixtures&&isSyntheticTest)throw new StorageError('Tài khoản HRM-Mini chưa được kích hoạt. Vui lòng liên hệ quản trị viên.');
      let accounts=enabled?await this.accounts.list() as Account[]:fallback;
      // Trên môi trường thực tế, tự động đồng bộ các tài khoản khởi tạo (admin + danh sách nhân sự mặc định) lên Cloud Firestore nếu chưa có
      if(!isSyntheticTest){
        const existingUsernames=new Set(accounts.map(a=>String(a.username||'').toLowerCase()));
        const missingSeeds=fallback.filter(a=>a.username&&!existingUsernames.has(a.username.toLowerCase()));
        if(missingSeeds.length>0){
          const preparedSeeds:Account[]=missingSeeds.map(seed=>{
            const hashed:Account={
              ...seed,
              contactEmail:seed.contactEmail!==undefined?seed.contactEmail:seed.email,
              passwordHash:seed.passwordHash||hashPassword(seed.password||'123456'),
            };
            delete hashed.password;
            return Object.fromEntries(Object.entries(hashed).filter(([,v])=>v!==undefined)) as Account;
          });
          if(enabled){
            for(const item of preparedSeeds){
              try{await this.accounts.create([item]);}catch{/* ignore if already exists */}
            }
          }
          accounts=[...preparedSeeds,...accounts];
        }
      }
      if(enabled&&!accounts.some(a=>a.status==='active'&&a.role==='admin'))throw new StorageError('Chưa có tài khoản quản trị HRM hoạt động.');
      const result={accounts,enabled};
      if(enabled)this.cached={...result,expires:Date.now()+15_000};
      return result;
    })();
    try{return await this.pending;}finally{this.pending=undefined;}
  }
  async save(account:Account,create=false){
    const value={...account};
    if(value.password){value.passwordHash=hashPassword(value.password);delete value.password;}
    const record=Object.fromEntries(Object.entries(value).filter(([,v])=>v!==undefined));
    if(create)await this.accounts.create([record]);
    else {const existing=await this.accounts.get(account.id);await this.accounts.update(account.id,record,existing.version);}
    this.invalidate();return value;
  }
  async remove(id:string){const existing=await this.accounts.get(id);await this.accounts.removeVersioned(id,existing.version);this.invalidate();}
  async resetToAdminOnly(defaultAdmin:Account){
    if(firestoreConfigured()){
      const currentList=await this.accounts.list() as Account[];
      for(const acc of currentList){
        if(acc.username!=='admin'&&acc.id!==defaultAdmin.id){
          try{await this.remove(acc.id);}catch{/* ignore */}
        }
      }
      const adminPayload:Account={
        ...defaultAdmin,
        passwordHash:hashPassword(defaultAdmin.password||'admin123'),
        status:'active',
        role:'admin',
        hrmRole:'admin',
      };
      delete adminPayload.password;
      try{
        const existing=await this.accounts.get(adminPayload.id);
        await this.accounts.update(adminPayload.id,adminPayload,existing.version);
      }catch{
        await this.accounts.create([adminPayload]);
      }
    }
    this.invalidate();
  }
}
export const accountStore=new AccountStore();

export class PermissionStore {
  private store=new FirestoreRecordStore('hrm_permissions',v=>v);
  private memoryCache:{roleMatrix?:any;accountCustomPerms?:any;updatedAt?:string}={};
  async load(){
    if(!firestoreConfigured()){
      return {provider:'local',data:this.memoryCache};
    }
    try{
      const doc=await this.store.get('default');
      return {provider:'firestore',data:doc.record};
    }catch(e){
      if(e instanceof StorageError&&e.status===404){
        return {provider:'firestore',data:this.memoryCache};
      }
      throw e;
    }
  }
  async save(payload:{roleMatrix:any;accountCustomPerms:any}){
    const record={
      id:'default',
      roleMatrix:payload.roleMatrix||{},
      accountCustomPerms:payload.accountCustomPerms||{},
      updatedAt:new Date().toISOString(),
    };
    this.memoryCache=record;
    if(!firestoreConfigured()){
      return {provider:'local',data:record};
    }
    try{
      const existing=await this.store.get('default');
      await this.store.update('default',record,existing.version);
    }catch(e){
      if(e instanceof StorageError&&e.status===404){
        await this.store.create([record]);
      }else{
        throw e;
      }
    }
    return {provider:'firestore',data:record};
  }
}
export const permissionStore=new PermissionStore();

export type NotificationCategory = 'health' | 'records' | 'cnb' | 'intake' | 'admin';

export interface NotificationLinkTarget {
  tab: string;
  subTab?: string;
}

export interface AppNotificationRecord {
  id: string;
  moduleId: string;
  category?: NotificationCategory;
  title: string;
  message: string;
  link?: NotificationLinkTarget;
  candidateNames?: string[];
  candidateCount?: number;
  phong?: string;
  nhaCungCap?: string;
  ngayHenKham?: string;
  createdBy: string;
  createdByEmail?: string;
  createdAt: string;
  readBy: string[];
  targetRole?: 'nhan_vien_y_te' | 'all';
}

export type HealthNotificationRecord = AppNotificationRecord;

export class HealthNotificationStore {
  private notifStore = new FirestoreRecordStore('hrm_health_notifications', v => v);
  private regStore = new FirestoreRecordStore('hrm_health_registrations', v => v);
  private memoryNotifs: AppNotificationRecord[] = [];
  private memoryRegs: any[] | null = null;
  private memoryRegsUpdatedAt = '';
  private memoryZaloInbox: any[] = [];
  private memoryZaloInboxUpdatedAt = '';
  private memoryStep1Drafts = new Map<string, { drafts: any[]; updatedAt: string }>();
  private step1DraftsLoaded = false;
  private readonly localStep1DraftsFile = path.resolve(process.cwd(), 'data', 'ksk-step1-drafts.json');

  private normalizeStep1UserKey(userEmail: string): string {
    return String(userEmail || '').trim().toLowerCase() || 'default';
  }

  private getStep1DraftDocId(userEmail: string): string {
    const key = this.normalizeStep1UserKey(userEmail);
    return `step1_draft_${Buffer.from(key, 'utf8').toString('base64url')}`;
  }

  private ensureLocalStep1DraftsLoaded() {
    if (this.step1DraftsLoaded) return;
    this.step1DraftsLoaded = true;
    try {
      if (!fs.existsSync(this.localStep1DraftsFile)) return;
      const raw = JSON.parse(fs.readFileSync(this.localStep1DraftsFile, 'utf8'));
      if (raw && typeof raw === 'object') {
        for (const [key, val] of Object.entries(raw as Record<string, any>)) {
          if (val && Array.isArray(val.drafts)) {
            this.memoryStep1Drafts.set(key, {
              drafts: val.drafts,
              updatedAt: String(val.updatedAt || ''),
            });
          }
        }
      }
    } catch {
      // ignore local file read error
    }
  }

  private persistLocalStep1Drafts() {
    try {
      fs.mkdirSync(path.dirname(this.localStep1DraftsFile), { recursive: true });
      const obj: Record<string, { drafts: any[]; updatedAt: string }> = {};
      for (const [key, val] of this.memoryStep1Drafts.entries()) {
        obj[key] = val;
      }
      fs.writeFileSync(this.localStep1DraftsFile, JSON.stringify(obj), 'utf8');
    } catch {
      // ignore local file write error (e.g. serverless read-only fs)
    }
  }

  private normalizeNotification(item: any): AppNotificationRecord {
    const moduleId = String(item?.moduleId || 'ksk_dang_ky');
    return {
      ...item,
      moduleId,
      readBy: Array.isArray(item?.readBy) ? item.readBy : [],
      candidateNames: Array.isArray(item?.candidateNames) ? item.candidateNames : [],
    };
  }

  async loadNotifications(): Promise<{
    provider: 'firestore' | 'local';
    notifications: AppNotificationRecord[];
    updatedAt: string;
  }> {
    if (!firestoreConfigured()) {
      return {
        provider: 'local',
        notifications: this.memoryNotifs.map(n => this.normalizeNotification(n)),
        updatedAt: new Date().toISOString(),
      };
    }
    try {
      const doc = await this.notifStore.get('default');
      const rawList = Array.isArray(doc.record?.items) ? doc.record.items : [];
      const list = rawList.map(n => this.normalizeNotification(n));
      this.memoryNotifs = list;
      return {
        provider: 'firestore',
        notifications: list,
        updatedAt: String(doc.record?.updatedAt || doc.version || new Date().toISOString()),
      };
    } catch (e) {
      if (e instanceof StorageError && e.status === 404) {
        return {
          provider: 'firestore',
          notifications: this.memoryNotifs.map(n => this.normalizeNotification(n)),
          updatedAt: new Date().toISOString(),
        };
      }
      throw e;
    }
  }

  private async persistNotifications(items: AppNotificationRecord[]) {
    const trimmed = items.slice(0, 200).map(n => this.normalizeNotification(n));
    this.memoryNotifs = trimmed;
    const record = {
      id: 'default',
      items: trimmed,
      updatedAt: new Date().toISOString(),
    };
    if (!firestoreConfigured()) {
      return { provider: 'local' as const, notifications: trimmed, updatedAt: record.updatedAt };
    }
    try {
      const existing = await this.notifStore.get('default');
      await this.notifStore.update('default', record, existing.version);
    } catch (e) {
      if (e instanceof StorageError && e.status === 404) {
        await this.notifStore.create([record]);
      } else {
        throw e;
      }
    }
    return { provider: 'firestore' as const, notifications: trimmed, updatedAt: record.updatedAt };
  }

  async addNotification(item: HealthNotificationRecord) {
    const current = await this.loadNotifications();
    const next = [item, ...current.notifications.filter(n => n.id !== item.id)];
    return this.persistNotifications(next);
  }

  async markAsRead(idOrAll: string, userKey: string) {
    const cleanKey = userKey.trim().toLowerCase();
    const current = await this.loadNotifications();
    const next = current.notifications.map(n => {
      if (idOrAll === 'ALL' || n.id === idOrAll) {
        const readBy = Array.isArray(n.readBy) ? [...n.readBy] : [];
        if (cleanKey && !readBy.includes(cleanKey)) {
          readBy.push(cleanKey);
        }
        return { ...n, readBy };
      }
      return n;
    });
    return this.persistNotifications(next);
  }

  async clearNotifications(idOrAll?: string) {
    if (!idOrAll || idOrAll === 'ALL') {
      return this.persistNotifications([]);
    }
    const current = await this.loadNotifications();
    const next = current.notifications.filter(n => n.id !== idOrAll);
    return this.persistNotifications(next);
  }

  async loadRegistrations(): Promise<{
    provider: 'firestore' | 'local';
    registrations: any[] | null;
    updatedAt: string;
  }> {
    if (!firestoreConfigured()) {
      return {
        provider: 'local',
        registrations: this.memoryRegs,
        updatedAt: this.memoryRegsUpdatedAt,
      };
    }
    try {
      const doc = await this.regStore.get('default');
      const items = Array.isArray(doc.record?.items) ? doc.record.items : null;
      this.memoryRegs = items;
      this.memoryRegsUpdatedAt = String(doc.record?.updatedAt || doc.version || '');
      return {
        provider: 'firestore',
        registrations: items,
        updatedAt: this.memoryRegsUpdatedAt,
      };
    } catch (e) {
      if (e instanceof StorageError && e.status === 404) {
        return {
          provider: 'firestore',
          registrations: this.memoryRegs,
          updatedAt: this.memoryRegsUpdatedAt,
        };
      }
      throw e;
    }
  }

  async saveRegistrations(items: any[]) {
    const safeItems = Array.isArray(items) ? items.slice(0, 500) : [];
    const updatedAt = new Date().toISOString();
    this.memoryRegs = safeItems;
    this.memoryRegsUpdatedAt = updatedAt;
    const record = {
      id: 'default',
      items: safeItems,
      updatedAt,
    };
    if (!firestoreConfigured()) {
      return { provider: 'local' as const, registrations: safeItems, updatedAt };
    }
    try {
      const existing = await this.regStore.get('default');
      await this.regStore.update('default', record, existing.version);
    } catch (e) {
      if (e instanceof StorageError && e.status === 404) {
        await this.regStore.create([record]);
      } else {
        throw e;
      }
    }
    return { provider: 'firestore' as const, registrations: safeItems, updatedAt };
  }

  async loadStep1Drafts(userEmail: string): Promise<{
    provider: 'firestore' | 'local';
    drafts: any[];
    updatedAt: string;
  }> {
    const userKey = this.normalizeStep1UserKey(userEmail);
    this.ensureLocalStep1DraftsLoaded();
    const localCached = this.memoryStep1Drafts.get(userKey) || { drafts: [], updatedAt: '' };

    if (!firestoreConfigured()) {
      return {
        provider: 'local',
        drafts: localCached.drafts,
        updatedAt: localCached.updatedAt,
      };
    }

    const docId = this.getStep1DraftDocId(userKey);
    try {
      const doc = await this.regStore.get(docId);
      const drafts = Array.isArray(doc.record?.drafts) ? doc.record.drafts : [];
      const updatedAt = String(doc.record?.updatedAt || doc.version || '');
      this.memoryStep1Drafts.set(userKey, { drafts, updatedAt });
      return { provider: 'firestore', drafts, updatedAt };
    } catch (e) {
      if (e instanceof StorageError && e.status === 404) {
        return {
          provider: 'firestore',
          drafts: localCached.drafts,
          updatedAt: localCached.updatedAt,
        };
      }
      throw e;
    }
  }

  async saveStep1Drafts(userEmail: string, drafts: any[]): Promise<{
    provider: 'firestore' | 'local';
    drafts: any[];
    updatedAt: string;
  }> {
    const userKey = this.normalizeStep1UserKey(userEmail);
    this.ensureLocalStep1DraftsLoaded();
    const safeDrafts = Array.isArray(drafts) ? drafts.slice(0, 300) : [];
    const updatedAt = new Date().toISOString();
    this.memoryStep1Drafts.set(userKey, { drafts: safeDrafts, updatedAt });
    this.persistLocalStep1Drafts();

    if (!firestoreConfigured()) {
      return { provider: 'local', drafts: safeDrafts, updatedAt };
    }

    const docId = this.getStep1DraftDocId(userKey);
    const record = {
      id: docId,
      userEmail: userKey,
      drafts: safeDrafts,
      updatedAt,
    };
    try {
      const existing = await this.regStore.get(docId);
      await this.regStore.update(docId, record, existing.version);
    } catch (e) {
      if (e instanceof StorageError && e.status === 404) {
        await this.regStore.create([record]);
      } else {
        throw e;
      }
    }
    return { provider: 'firestore', drafts: safeDrafts, updatedAt };
  }

  async clearAllStep1Drafts(): Promise<void> {
    this.ensureLocalStep1DraftsLoaded();
    this.memoryStep1Drafts.clear();
    this.persistLocalStep1Drafts();
    if (!firestoreConfigured()) return;
    try {
      const allDocs = await this.regStore.list();
      for (const doc of allDocs) {
        const id = String(doc?.id || '');
        if (id.startsWith('step1_draft_')) {
          await this.regStore.delete(id);
        }
      }
    } catch {
      // ignore cleanup errors
    }
  }

  async loadZaloInbox(): Promise<{
    provider: 'firestore' | 'local';
    items: any[];
    updatedAt: string;
  }> {
    if (!firestoreConfigured()) {
      return {
        provider: 'local',
        items: this.memoryZaloInbox,
        updatedAt: this.memoryZaloInboxUpdatedAt,
      };
    }
    try {
      const doc = await this.regStore.get('zalo_ksk_inbox');
      const items = Array.isArray(doc.record?.items) ? doc.record.items : [];
      this.memoryZaloInbox = items;
      this.memoryZaloInboxUpdatedAt = String(doc.record?.updatedAt || doc.version || '');
      return {
        provider: 'firestore',
        items,
        updatedAt: this.memoryZaloInboxUpdatedAt,
      };
    } catch (e) {
      if (e instanceof StorageError && e.status === 404) {
        return {
          provider: 'firestore',
          items: this.memoryZaloInbox,
          updatedAt: this.memoryZaloInboxUpdatedAt,
        };
      }
      throw e;
    }
  }

  private async persistZaloInbox(items: any[]) {
    const safeItems = Array.isArray(items) ? items.slice(0, 300) : [];
    const updatedAt = new Date().toISOString();
    this.memoryZaloInbox = safeItems;
    this.memoryZaloInboxUpdatedAt = updatedAt;
    const record = {
      id: 'zalo_ksk_inbox',
      items: safeItems,
      updatedAt,
    };
    if (!firestoreConfigured()) {
      return { provider: 'local' as const, items: safeItems, updatedAt };
    }
    try {
      const existing = await this.regStore.get('zalo_ksk_inbox');
      await this.regStore.update('zalo_ksk_inbox', record, existing.version);
    } catch (e) {
      if (e instanceof StorageError && e.status === 404) {
        await this.regStore.create([record]);
      } else {
        throw e;
      }
    }
    return { provider: 'firestore' as const, items: safeItems, updatedAt };
  }

  async addZaloInboxItem(item: any) {
    const current = await this.loadZaloInbox();
    const cccd = String(item?.soCCCD || '').trim();
    const ngayHen = String(item?.ngayHenKham || '').trim();
    const existing = cccd
      ? current.items.find(
          (x) =>
            String(x?.soCCCD || '').trim() === cccd &&
            String(x?.ngayHenKham || '').trim() === ngayHen
        )
      : null;
    if (existing) {
      return {
        provider: current.provider,
        duplicate: true,
        item: existing,
        items: current.items,
        updatedAt: current.updatedAt,
      };
    }
    const next = [item, ...current.items];
    const saved = await this.persistZaloInbox(next);
    return {
      provider: saved.provider,
      duplicate: false,
      item,
      items: saved.items,
      updatedAt: saved.updatedAt,
    };
  }

  async consumeZaloInboxItems(ids: string[]) {
    const idSet = new Set((ids || []).map((id) => String(id || '').trim()).filter(Boolean));
    const current = await this.loadZaloInbox();
    const next =
      idSet.size === 0 ? [] : current.items.filter((x) => !idSet.has(String(x?.id || '')));
    return this.persistZaloInbox(next);
  }
}

export const healthNotificationStore = new HealthNotificationStore();


export function createAccountRouter(accounts:()=>Account[]){
  const router=Router();
  const route=(fn:(req:any,res:any)=>Promise<any>)=>async(req:any,res:any)=>{
    try{res.set('Cache-Control','no-store');res.json({success:true,...await fn(req,res)});}
    catch(e){res.status(e instanceof StorageError?e.status:500).json({success:false,error:e instanceof StorageError?e.message:'Không lưu được tài khoản. Vui lòng thử lại.'});}
  };
  router.get('/',route(async()=>({users:accounts().map(publicAccount)})));
  router.post('/reset-to-admin',route(async()=>{
    const adminAcc:Account={
      id:'usr_admin_01',
      username:'admin',
      password:'admin123',
      email:'happyendpu@gmail.com',
      contactEmail:'happyendpu@gmail.com',
      fullName:'Quản Trị Viên Hệ Thống',
      role:'admin',
      hrmRole:'admin',
      status:'active',
      createdAt:'2026-09-01T08:00:00.000Z',
    };
    await accountStore.resetToAdminOnly(adminAcc);
    return {message:'Đã xóa toàn bộ tài khoản phụ trên Cloud và chỉ giữ lại tài khoản admin (admin123).'};
  }));
  router.post('/',route(async(req)=>{
    const username=String(req.body.username||'').trim().toLowerCase(),contactEmail=String(req.body.email||'').trim().toLowerCase();
    if(username.length<3||!String(req.body.fullName||'').trim()||typeof req.body.password!=='string'||req.body.password.length<6||req.body.password.length>1000)throw new StorageError('Mã đăng nhập, họ tên và mật khẩu tối thiểu 6 ký tự là bắt buộc.',400);
    if(accounts().some(a=>a.username===username||(contactEmail&&a.contactEmail===contactEmail)))throw new StorageError('Mã đăng nhập hoặc email đã được sử dụng.',409);
    const id='usr_'+randomUUID();
    const role=req.body.role==='admin'?'admin':'employee';
    const validSubRoles: HrmSubRole[]=['admin','nhan_vien_tuyen_dung','nhan_vien_y_te','nhan_vien_quan_ly_ho_so','nhan_vien_dao_tao','nhan_vien_cham_cong','truong_nhom_cnb','truong_nhom_tuyen_dung','quan_ly_nhan_su','nhan_vien_nhan_su'];
    const validTrainingRoles: TrainingAccessRole[]=['admin','training_admin','manager','trainer','trainee','management'];
    const hrmRole: HrmSubRole=role==='admin'?'admin':(validSubRoles.includes(req.body.hrmRole)?req.body.hrmRole:'nhan_vien_tuyen_dung');
    const trainingRole: TrainingAccessRole | undefined = validTrainingRoles.includes(req.body.trainingRole) ? req.body.trainingRole : undefined;
    const user=await accountStore.save({id,username,email:`${id}@hrm-accounts.invalid`,contactEmail,fullName:String(req.body.fullName).trim(),role,hrmRole,trainingRole,status:'active',password:req.body.password,createdAt:new Date().toISOString()},true);
    return {user:publicAccount(user),message:'Đã tạo tài khoản.'};
  }));
  router.put('/:id',route(async(req)=>{
    const previous=accounts().find(a=>a.id===req.params.id);if(!previous)throw new StorageError('Không tìm thấy tài khoản.',404);
    const user={...previous},input=req.body;
    if(input.fullName)user.fullName=String(input.fullName).trim();
    if(input.email!==undefined&&input.email!==user.email){
      const email=String(input.email).trim().toLowerCase();
      if(email&&accounts().some(a=>a.id!==user.id&&a.contactEmail===email))throw new StorageError('Email đã được sử dụng.',409);
      user.contactEmail=email;
    }
    if(input.password){if(typeof input.password!=='string'||input.password.length<6||input.password.length>1000)throw new StorageError('Mật khẩu phải từ 6 đến 1000 ký tự.',400);user.password=input.password;}
    const validSubRoles: HrmSubRole[]=['admin','nhan_vien_tuyen_dung','nhan_vien_y_te','nhan_vien_quan_ly_ho_so','nhan_vien_dao_tao','nhan_vien_cham_cong','truong_nhom_cnb','truong_nhom_tuyen_dung','quan_ly_nhan_su','nhan_vien_nhan_su'];
    const validTrainingRoles: TrainingAccessRole[]=['admin','training_admin','manager','trainer','trainee','management'];
    if(['admin','employee'].includes(input.role)&&input.role!==user.role){user.role=input.role;user.hrmRole=input.role==='admin'?'admin':'nhan_vien_tuyen_dung';}
    if(validSubRoles.includes(input.hrmRole)){user.hrmRole=input.hrmRole;if(input.hrmRole==='admin')user.role='admin';else if(user.role!=='admin'||input.role==='employee')user.role='employee';}
    if(input.trainingRole===''){delete user.trainingRole;}
    else if(validTrainingRoles.includes(input.trainingRole)){user.trainingRole=input.trainingRole;}
    if(['active','locked'].includes(input.status))user.status=input.status;
    if(previous.role==='admin'&&(user.role!=='admin'||user.status!=='active')&&!accounts().some(a=>a.id!==user.id&&a.role==='admin'&&a.status==='active'))throw new StorageError('Phải giữ ít nhất một quản trị viên hoạt động.',400);
    const saved=await accountStore.save(user);return {user:publicAccount(saved),message:'Đã cập nhật tài khoản.'};
  }));
  router.delete('/:id',route(async(req,res)=>{
    if(req.params.id===res.locals.personnelUser.id)throw new StorageError('Không thể tự xóa tài khoản đang đăng nhập.',400);
    const existing=accounts().find(a=>a.id===req.params.id);if(!existing)throw new StorageError('Không tìm thấy tài khoản.',404);
    if(existing.role==='admin'&&!accounts().some(a=>a.id!==existing.id&&a.role==='admin'&&a.status==='active'))throw new StorageError('Phải giữ ít nhất một quản trị viên hoạt động.',400);
    await accountStore.remove(existing.id);return {message:'Đã xóa tài khoản.'};
  }));
  return router;
}
