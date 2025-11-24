import React, { useState, useEffect, useRef } from 'react';
import { db } from '../services/db';
import { KBItem, ChatLog, Feedback } from '../types';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

const AdminDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'kb' | 'logs' | 'stats'>('stats');
  const [kbItems, setKbItems] = useState<KBItem[]>([]);
  const [logs, setLogs] = useState<ChatLog[]>([]);
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  
  // KB Form State
  const [newQ, setNewQ] = useState('');
  const [newA, setNewA] = useState('');
  const [newTags, setNewTags] = useState('');
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    refreshData();
  }, []);

  const refreshData = () => {
    setKbItems(db.getKB());
    setLogs(db.getLogs());
    setFeedback(db.getFeedback());
  };

  const handleAddKB = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQ || !newA) return;

    const newItem: KBItem = {
      id: Date.now().toString(),
      question: newQ,
      answer: newA,
      tags: newTags.split(',').map(t => t.trim())
    };

    const updated = [...kbItems, newItem];
    db.saveKB(updated);
    setKbItems(updated);
    setNewQ('');
    setNewA('');
    setNewTags('');
  };

  const handleDeleteKB = (id: string) => {
    const updated = kbItems.filter(item => item.id !== id);
    db.saveKB(updated);
    setKbItems(updated);
  };
  
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target?.result as string;
        const parsed = JSON.parse(content);
        
        if (!Array.isArray(parsed)) {
          alert("الملف لازم يكون بصيغة JSON Array");
          return;
        }

        const newItems: KBItem[] = parsed.map((item: any) => ({
          id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
          question: item.question || "",
          answer: item.answer || "",
          tags: Array.isArray(item.tags) ? item.tags : (item.tags ? [item.tags] : [])
        })).filter(i => i.question && i.answer);

        if (newItems.length === 0) {
           alert("ملقتش بيانات صالحة في الملف. تأكد ان الحقول question و answer موجودة.");
           return;
        }

        const updated = [...kbItems, ...newItems];
        db.saveKB(updated);
        setKbItems(updated);
        alert(`تم استيراد ${newItems.length} سؤال بنجاح`);
      } catch (err) {
        console.error(err);
        alert("فشل قراءة الملف. تأكد انه JSON سليم");
      }
    };
    reader.readAsText(file);
    e.target.value = ''; // Reset input
  };

  const handleExportKB = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(kbItems, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", "mosaad_estock_data.json");
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  // Stats Calculation
  const averageRating = feedback.length 
    ? (feedback.reduce((acc, curr) => acc + curr.rating, 0) / feedback.length).toFixed(1) 
    : 'N/A';
  
  const totalCalls = logs.length;
  
  const ratingData = [1, 2, 3, 4, 5].map(star => ({
    name: `${star} Stars`,
    count: feedback.filter(f => f.rating === star).length
  }));

  return (
    <div className="max-w-6xl mx-auto p-6 bg-white rounded-xl shadow-lg min-h-[80vh]">
      <div className="flex justify-between items-center mb-8 border-b pb-4">
        <h1 className="text-3xl font-bold text-gray-800">لوحة التحكم</h1>
        <div className="space-x-4 space-x-reverse">
          <button 
            onClick={() => setActiveTab('stats')}
            className={`px-4 py-2 rounded-lg font-medium transition ${activeTab === 'stats' ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-100'}`}
          >
            الإحصائيات
          </button>
          <button 
            onClick={() => setActiveTab('kb')}
            className={`px-4 py-2 rounded-lg font-medium transition ${activeTab === 'kb' ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-100'}`}
          >
             قاعدة المعرفة
          </button>
          <button 
            onClick={() => setActiveTab('logs')}
            className={`px-4 py-2 rounded-lg font-medium transition ${activeTab === 'logs' ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-100'}`}
          >
            سجل المحادثات
          </button>
        </div>
      </div>

      {activeTab === 'stats' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-blue-50 p-6 rounded-xl border border-blue-100">
            <h3 className="text-gray-500 font-medium">إجمالي المحادثات</h3>
            <p className="text-4xl font-bold text-blue-700 mt-2">{totalCalls}</p>
          </div>
          <div className="bg-yellow-50 p-6 rounded-xl border border-yellow-100">
            <h3 className="text-gray-500 font-medium">متوسط التقييم</h3>
            <p className="text-4xl font-bold text-yellow-600 mt-2">{averageRating} / 5.0</p>
          </div>
          <div className="bg-green-50 p-6 rounded-xl border border-green-100">
            <h3 className="text-gray-500 font-medium">عدد الأسئلة المعرفة</h3>
            <p className="text-4xl font-bold text-green-700 mt-2">{kbItems.length}</p>
          </div>

          <div className="col-span-1 md:col-span-3 mt-8 h-80">
            <h3 className="text-xl font-bold text-gray-800 mb-4">توزيع التقييمات</h3>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ratingData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {activeTab === 'kb' && (
        <div className="space-y-8">
          <div className="bg-gray-50 p-6 rounded-xl border border-gray-200">
            <div className="flex justify-between items-start mb-6">
                <h3 className="text-lg font-bold text-gray-800">إدارة قاعدة المعرفة</h3>
                <div className="flex gap-2">
                    <button 
                        onClick={handleExportKB}
                        className="bg-gray-600 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-gray-700 transition flex items-center gap-2 shadow-sm"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                        </svg>
                         تصدير (Backup)
                    </button>
                    
                    <input 
                        type="file" 
                        accept=".json" 
                        ref={fileInputRef}
                        className="hidden" 
                        onChange={handleFileUpload}
                    />
                    <button 
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-green-700 transition flex items-center gap-2 shadow-sm"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m6.75 12l-3-3m0 0l-3 3m3-3v6" />
                        </svg>
                         استيراد (JSON)
                    </button>
                </div>
            </div>
            
            <p className="text-[10px] text-gray-400 -mt-4 mb-4 text-left" dir="ltr">Format: [{"question": "...", "answer": "..."}]</p>

            <form onSubmit={handleAddKB} className="grid grid-cols-1 gap-4 border-t border-gray-200 pt-4">
              <p className="text-sm font-bold text-gray-500">إضافة يدوية:</p>
              <input
                type="text"
                placeholder="السؤال (مثل: نسيت كلمة السر؟)"
                value={newQ}
                onChange={e => setNewQ(e.target.value)}
                className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
              <textarea
                placeholder="الإجابة النموذجية"
                value={newA}
                onChange={e => setNewA(e.target.value)}
                rows={3}
                className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
              <input
                type="text"
                placeholder="كلمات مفتاحية (مفصول بفاصلة)"
                value={newTags}
                onChange={e => setNewTags(e.target.value)}
                className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
              <button type="submit" className="bg-blue-600 text-white py-3 rounded-lg font-bold hover:bg-blue-700 transition">
                حفظ في قاعدة البيانات
              </button>
            </form>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="bg-gray-100 text-gray-700">
                  <th className="p-4 border-b">السؤال</th>
                  <th className="p-4 border-b">الإجابة</th>
                  <th className="p-4 border-b">الكلمات المفتاحية</th>
                  <th className="p-4 border-b">إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {kbItems.map(item => (
                  <tr key={item.id} className="hover:bg-gray-50">
                    <td className="p-4 border-b font-medium">{item.question}</td>
                    <td className="p-4 border-b text-gray-600 max-w-xs">{item.answer}</td>
                    <td className="p-4 border-b text-sm">
                      <div className="flex flex-wrap gap-2">
                        {item.tags.map(tag => (
                          <span key={tag} className="bg-gray-200 px-2 py-1 rounded text-xs">{tag}</span>
                        ))}
                      </div>
                    </td>
                    <td className="p-4 border-b">
                      <button 
                        onClick={() => handleDeleteKB(item.id)}
                        className="text-red-500 hover:text-red-700 text-sm font-bold"
                      >
                        حذف
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'logs' && (
        <div className="overflow-hidden rounded-xl border border-gray-200">
          <div className="overflow-x-auto">
            <table className="w-full text-right">
              <thead className="bg-gray-100">
                <tr>
                  <th className="p-4 text-sm font-semibold text-gray-600">التاريخ</th>
                  <th className="p-4 text-sm font-semibold text-gray-600">المدة</th>
                  <th className="p-4 text-sm font-semibold text-gray-600">استفسارات المستخدم (Transcription)</th>
                  <th className="p-4 text-sm font-semibold text-gray-600">التقييم</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {logs.map(log => {
                  const logFeedback = feedback.find(f => f.chatId === log.id);
                  return (
                    <tr key={log.id} className="hover:bg-gray-50 transition">
                      <td className="p-4 text-sm text-gray-500">
                        {new Date(log.timestamp).toLocaleString('ar-EG')}
                      </td>
                      <td className="p-4 text-sm font-medium">
                        {log.duration.toFixed(1)} ثانية
                      </td>
                      <td className="p-4 text-sm text-gray-800 max-w-md truncate" title={log.userQuery}>
                        {log.userQuery || "لم يتم التعرف على صوت"}
                      </td>
                      <td className="p-4">
                        {logFeedback ? (
                          <span className="flex items-center text-yellow-500 font-bold">
                            {logFeedback.rating} ★
                          </span>
                        ) : (
                          <span className="text-gray-400 text-xs">بدون تقييم</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {logs.length === 0 && (
            <div className="p-8 text-center text-gray-500">لا توجد محادثات مسجلة حتى الآن</div>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;