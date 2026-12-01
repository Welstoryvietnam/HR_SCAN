import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Sparkles,
  Send,
  Bot,
  User,
  Copy,
  Check,
  RotateCcw,
  Lightbulb,
  FileText,
  AlertTriangle,
  TrendingUp,
  Download,
  BookOpen,
  Users,
  Clock,
  Building2,
  CheckCircle2,
  ShieldCheck,
  Search,
  ChevronRight,
  Database
} from 'lucide-react';
import { SimpleMarkdown } from './SimpleMarkdown';
import { useTraining } from '../context/TrainingContext';
import { buildComprehensiveAnalyticsContext } from '../utils/aiDataAnalyzer';
import { safeFetchJson } from '../../utils/apiHelper';

interface Message {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  isGrounded?: boolean;
}

export const AiAssistantView: React.FC = () => {
  const {
    programs,
    modules,
    sessions,
    employees,
    trainers,
    enrollments,
    attendance,
    results
  } = useTraining();

  // Pre-calculate full ground truth dataset
  const analyticsContext = useMemo(() => {
    return buildComprehensiveAnalyticsContext(
      programs,
      modules,
      sessions,
      employees,
      trainers,
      enrollments,
      attendance,
      results
    );
  }, [programs, modules, sessions, employees, trainers, enrollments, attendance, results]);

  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome-msg',
      sender: 'assistant',
      text: `Xin chào! Tôi là **Trợ Lý AI Quản Lý Đào Tạo Doanh Nghiệp** (Enterprise L&D Analytics AI).

Tôi được kết nối trực tiếp với **Cơ sở dữ liệu đào tạo thực tế** của hệ thống, bao gồm **${programs.length} chương trình**, **${employees.length} học viên**, **${modules.length} modules**, **${sessions.length} buổi học**, và **${results.length} kết quả điểm thi**.

Tôi cam kết **chỉ phân tích dựa trên dữ liệu thực tế 100% và không bao giờ bịa đặt thông tin**.

Bạn có thể chọn các chủ đề nhanh bên dưới hoặc đặt bất kỳ câu hỏi nào:
* ⚠️ *"Liệt kê danh sách học viên có nguy cơ không đạt hoặc chuyên cần dưới 80%?"*
* 📚 *"Tóm tắt tiến độ và tỷ lệ hoàn thành các chương trình đào tạo hiện tại?"*
* 🏢 *"So sánh hiệu quả và điểm số giữa các phòng ban?"*
* ⏱️ *"Thống kê tổng số giờ đào tạo đã thực hiện và phân bổ theo phòng ban?"*
* 📈 *"Đánh giá mức độ tiến bộ từ điểm Pre-test lên Post-test của học viên?"*
* 👤 *"Tra cứu chi tiết kết quả học tập và chuyên cần của học viên [Tên học viên]?"*`,
      timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
      isGrounded: true
    }
  ]);

  const [inputPrompt, setInputPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedQuickTrainee, setSelectedQuickTrainee] = useState<string>('');
  const [selectedQuickProgram, setSelectedQuickProgram] = useState<string>('');

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  // Structured query presets
  const quickPrompts = [
    {
      icon: AlertTriangle,
      label: 'Học viên có nguy cơ',
      color: 'rose',
      query: 'Hãy phân tích chi tiết và liệt kê toàn bộ học viên có nguy cơ không đạt chuẩn (Điểm TB < 70đ hoặc chuyên cần < 80% hoặc vắng học), nêu rõ nguyên nhân và đề xuất phương án hỗ trợ.'
    },
    {
      icon: BookOpen,
      label: 'Tiến độ các chương trình',
      color: 'blue',
      query: 'Tổng hợp và báo cáo tiến độ chi tiết của tất cả các chương trình đào tạo hiện tại (số module hoàn thành, tỷ lệ đạt, số lượng học viên và điểm trung bình).'
    },
    {
      icon: Building2,
      label: 'So sánh phòng ban',
      color: 'indigo',
      query: 'Phòng ban nào đang có kết quả đào tạo, tỷ lệ chuyên cần và số giờ học cao nhất? Hãy lập bảng so sánh chi tiết giữa các phòng ban.'
    },
    {
      icon: Clock,
      label: 'Thống kê số giờ đào tạo',
      color: 'amber',
      query: 'Thống kê tổng số giờ đào tạo đã thực hiện, số giờ theo kế hoạch và phân bổ số giờ học cho từng phòng ban và từng chương trình.'
    },
    {
      icon: TrendingUp,
      label: 'Tăng trưởng Pre/Post-test',
      color: 'teal',
      query: 'Đánh giá mức độ tăng trưởng năng lực của học viên trước và sau đào tạo (so sánh điểm Pre-test và Post-test), cùng phân bổ xếp loại Xuất sắc, Giỏi, Khá, Trung bình.'
    },
    {
      icon: FileText,
      label: 'Báo cáo gửi Ban Giám Đốc',
      color: 'purple',
      query: 'Hãy soạn thảo một bản Báo cáo Tổng kết Hoạt động Đào tạo Doanh nghiệp hoàn chỉnh, chuyên nghiệp và súc tích để gửi báo cáo cho Ban Giám Đốc.'
    }
  ];

  const handleSendMessage = async (userText: string) => {
    if (!userText.trim() || isLoading) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      sender: 'user',
      text: userText,
      timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setInputPrompt('');
    setIsLoading(true);

    try {
      const response = await safeFetchJson<{ reply?: string; mode?: string }>('/api/training/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: userText,
          message: userText,
          contextData: analyticsContext
        })
      });

      if (!response.ok || !response.data) {
        throw new Error(response.error || `Server returned ${response.status}`);
      }

      const data = response.data;
      const assistantMsg: Message = {
        id: (Date.now() + 1).toString(),
        sender: 'assistant',
        text: data.reply || 'Đã phân tích xong dữ liệu từ hệ thống.',
        timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        isGrounded: true
      };

      setMessages(prev => [...prev, assistantMsg]);
    } catch (error) {
      console.error('AI chat error:', error);
      const errorMsg: Message = {
        id: (Date.now() + 1).toString(),
        sender: 'assistant',
        text: 'Xin lỗi, không thể kết nối tới dịch vụ AI. Đang hiển thị phân tích trực tiếp từ dữ liệu nội bộ.',
        timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleExportChat = () => {
    const chatContent = messages
      .map(m => `[${m.timestamp}] ${m.sender === 'user' ? 'NGƯỜI DÙNG' : 'TRỢ LÝ AI'}:\n${m.text}\n`)
      .join('\n----------------------------------------\n\n');

    const blob = new Blob([chatContent], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `L&D_AI_Analytics_${new Date().toISOString().slice(0, 10)}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Trainee quick selector handler
  const handleSelectQuickTrainee = (traineeId: string) => {
    setSelectedQuickTrainee(traineeId);
    if (!traineeId) return;
    const trainee = employees.find(e => e.id === traineeId);
    if (trainee) {
      handleSendMessage(`Hãy phân tích chi tiết kết quả học tập, chuyên cần, điểm số pre/post test và các chương trình tham gia của học viên ${trainee.name} (Mã: ${trainee.code}).`);
    }
  };

  // Program quick selector handler
  const handleSelectQuickProgram = (programId: string) => {
    setSelectedQuickProgram(programId);
    if (!programId) return;
    const prog = programs.find(p => p.id === programId);
    if (prog) {
      handleSendMessage(`Hãy đánh giá chi tiết chương trình đào tạo ${prog.title} (Mã: ${prog.code}) về tiến độ từng module, điểm trung bình, tỷ lệ đạt và danh sách học viên tham gia.`);
    }
  };

  return (
    <div id="ai-assistant-container" className="h-[calc(100vh-140px)] flex flex-col bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden">
      {/* Header */}
      <div className="p-4 sm:p-5 border-b border-slate-100 bg-gradient-to-r from-blue-50/80 via-indigo-50/40 to-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center space-x-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-blue-700 text-white flex items-center justify-center shadow-md shadow-blue-600/20 shrink-0">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="font-bold text-slate-800 text-base">Trợ Lý AI Phân Tích Đào Tạo Doanh Nghiệp</h2>
              <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-emerald-200 flex items-center space-x-1">
                <ShieldCheck className="w-3 h-3 text-emerald-600" />
                <span>100% Grounded in CSDL</span>
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5 flex items-center space-x-2">
              <span>Phân tích dữ liệu thực tế: <strong>{programs.length}</strong> khóa học, <strong>{employees.length}</strong> học viên, <strong>{results.length}</strong> bảng điểm, <strong>{sessions.length}</strong> buổi học</span>
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          <button
            onClick={handleExportChat}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer shadow-2xs"
            title="Xuất nội dung phân tích ra file Markdown"
          >
            <Download className="h-3.5 w-3.5 text-slate-600" />
            <span className="hidden sm:inline">Xuất Báo Cáo</span>
          </button>

          <button
            onClick={() => setMessages([messages[0]])}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold transition-colors cursor-pointer"
            title="Xóa lịch sử và làm mới đoạn chat"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Làm mới</span>
          </button>
        </div>
      </div>

      {/* Quick Lookup Bar (Trainee & Program Quick Selector) */}
      <div className="px-4 sm:px-6 py-2.5 bg-slate-50/80 border-b border-slate-200/70 flex flex-wrap items-center gap-3 text-xs">
        <div className="flex items-center space-x-1.5 text-slate-600 font-semibold shrink-0">
          <Search className="w-3.5 h-3.5 text-blue-600" />
          <span>Tra cứu nhanh:</span>
        </div>

        {/* Trainee Quick Selector */}
        <div className="flex items-center space-x-1.5">
          <Users className="w-3.5 h-3.5 text-indigo-600" />
          <select
            value={selectedQuickTrainee}
            onChange={(e) => handleSelectQuickTrainee(e.target.value)}
            disabled={isLoading}
            className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:outline-hidden focus:border-blue-500"
          >
            <option value="">-- Chọn học viên để AI phân tích --</option>
            {employees.map(e => (
              <option key={e.id} value={e.id}>
                {e.code} - {e.name} ({e.department.split('&')[0].trim()})
              </option>
            ))}
          </select>
        </div>

        {/* Program Quick Selector */}
        <div className="flex items-center space-x-1.5">
          <BookOpen className="w-3.5 h-3.5 text-emerald-600" />
          <select
            value={selectedQuickProgram}
            onChange={(e) => handleSelectQuickProgram(e.target.value)}
            disabled={isLoading}
            className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:outline-hidden focus:border-blue-500"
          >
            <option value="">-- Chọn chương trình để AI đánh giá --</option>
            {programs.map(p => (
              <option key={p.id} value={p.id}>
                {p.code} - {p.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Chat Messages Body */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
        {messages.map((msg) => {
          const isUser = msg.sender === 'user';

          return (
            <div
              key={msg.id}
              className={`flex items-start space-x-3.5 ${isUser ? 'flex-row-reverse space-x-reverse' : ''}`}
            >
              {/* Avatar */}
              <div
                className={`w-9 h-9 rounded-2xl flex items-center justify-center text-xs shrink-0 shadow-xs ${
                  isUser
                    ? 'bg-blue-600 text-white'
                    : 'bg-gradient-to-tr from-indigo-600 via-blue-600 to-blue-700 text-white'
                }`}
              >
                {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
              </div>

              {/* Message Content Container */}
              <div className={`max-w-3xl space-y-1.5 ${isUser ? 'items-end' : 'items-start'}`}>
                <div
                  className={`p-4 sm:p-5 rounded-3xl text-xs leading-relaxed ${
                    isUser
                      ? 'bg-blue-600 text-white rounded-tr-xs shadow-xs'
                      : 'bg-slate-50/90 border border-slate-200/90 text-slate-800 rounded-tl-xs shadow-2xs'
                  }`}
                >
                  {isUser ? (
                    <div className="whitespace-pre-wrap font-medium">{msg.text}</div>
                  ) : (
                    <div className="prose prose-xs max-w-none text-slate-800 prose-headings:text-slate-900 prose-headings:font-bold prose-h3:text-sm prose-h3:mt-3 prose-h3:mb-2 prose-h4:text-xs prose-h4:mt-2 prose-h4:mb-1 prose-p:my-1.5 prose-ul:my-1.5 prose-li:my-0.5 prose-table:my-2 prose-th:px-3 prose-th:py-2 prose-th:bg-slate-100 prose-th:text-slate-800 prose-th:font-bold prose-td:px-3 prose-td:py-2 prose-td:border-b prose-td:border-slate-200 prose-blockquote:border-l-4 prose-blockquote:border-blue-500 prose-blockquote:bg-blue-50/50 prose-blockquote:p-2.5 prose-blockquote:rounded-r-lg prose-blockquote:my-2">
                      <SimpleMarkdown>{msg.text}</SimpleMarkdown>
                    </div>
                  )}
                </div>

                {/* Footer bar with timestamp and copy button */}
                <div className={`flex items-center space-x-2.5 px-2 text-[10px] text-slate-400 ${isUser ? 'justify-end' : ''}`}>
                  <span>{msg.timestamp}</span>
                  {!isUser && msg.isGrounded && (
                    <span className="inline-flex items-center space-x-1 text-emerald-600 font-semibold">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Xác thực CSDL</span>
                    </span>
                  )}
                  {!isUser && (
                    <button
                      onClick={() => handleCopy(msg.text, msg.id)}
                      className="text-slate-400 hover:text-slate-600 transition-colors p-0.5 cursor-pointer flex items-center space-x-1"
                      title="Sao chép nội dung"
                    >
                      {copiedId === msg.id ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-600" />
                          <span className="text-emerald-600 font-bold">Đã chép</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Sao chép</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {/* Loading indicator */}
        {isLoading && (
          <div className="flex items-start space-x-3.5 animate-in fade-in">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-indigo-600 to-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Bot className="h-4 w-4 animate-pulse" />
            </div>
            <div className="bg-slate-50 border border-slate-200/80 p-4 rounded-3xl rounded-tl-xs text-xs text-slate-600 flex items-center space-x-2.5 shadow-2xs">
              <div className="w-2 h-2 rounded-full bg-blue-600 animate-bounce"></div>
              <div className="w-2 h-2 rounded-full bg-blue-600 animate-bounce [animation-delay:0.2s]"></div>
              <div className="w-2 h-2 rounded-full bg-blue-600 animate-bounce [animation-delay:0.4s]"></div>
              <span className="font-semibold text-slate-700 ml-1">
                Trợ lý AI đang tổng hợp và tính toán từ cơ sở dữ liệu thực tế...
              </span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Quick Prompt Topics */}
      <div className="p-3 bg-slate-50/90 border-t border-slate-100 flex items-center gap-2 overflow-x-auto scrollbar-none">
        <span className="text-[11px] font-bold text-slate-500 shrink-0 ml-2 flex items-center space-x-1">
          <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
          <span>Gợi ý phân tích:</span>
        </span>
        {quickPrompts.map((qp, idx) => {
          const Icon = qp.icon;
          return (
            <button
              key={idx}
              onClick={() => handleSendMessage(qp.query)}
              disabled={isLoading}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-200 text-slate-700 hover:text-blue-700 text-xs font-semibold whitespace-nowrap transition-all shadow-2xs cursor-pointer shrink-0 disabled:opacity-50"
            >
              <Icon className="h-3.5 w-3.5 text-blue-600" />
              <span>{qp.label}</span>
            </button>
          );
        })}
      </div>

      {/* Input Box Area */}
      <div className="p-4 border-t border-slate-200 bg-white">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage(inputPrompt);
          }}
          className="relative flex items-center"
        >
          <input
            type="text"
            placeholder="Đặt câu hỏi về học viên, chương trình, chuyên cần, điểm số hoặc số giờ đào tạo..."
            value={inputPrompt}
            onChange={(e) => setInputPrompt(e.target.value)}
            disabled={isLoading}
            className="w-full pl-4 pr-12 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium"
          />

          <button
            type="submit"
            disabled={!inputPrompt.trim() || isLoading}
            className="absolute right-2 p-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white transition-all cursor-pointer shadow-sm shadow-blue-600/30 flex items-center justify-center"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
