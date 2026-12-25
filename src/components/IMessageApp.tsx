import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Copy, Check, Trash2, MessageSquare, ShieldCheck, Info } from 'lucide-react';
import { useHardwareState } from '../lib/hardware';
import {
  DEVICE_SMS_UPDATED_EVENT,
  DeviceSmsMessage,
  deleteSmsMessage,
  markAllSmsRead,
  readSmsInbox,
} from '../lib/smsInbox';

interface IMessageAppProps {
  onTriggerNotification?: (title: string, body: string) => void;
  addLog?: (msg: string) => void;
}

export const IMessageApp: React.FC<IMessageAppProps> = () => {
  const { isAndroid, isSamsungZFold8 } = useHardwareState();
  const isAndroidStyle = isAndroid || isSamsungZFold8;

  const [messages, setMessages] = useState<DeviceSmsMessage[]>(() => readSmsInbox());
  const [activeSender, setActiveSender] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => setMessages(readSmsInbox());
    sync();
    markAllSmsRead();
    window.addEventListener(DEVICE_SMS_UPDATED_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(DEVICE_SMS_UPDATED_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  // Group threads by sender
  const threads = useMemo(() => {
    const map = new Map<string, DeviceSmsMessage[]>();
    for (const m of messages) {
      const key = m.sender || 'Unknown';
      const arr = map.get(key) || [];
      arr.push(m);
      map.set(key, arr);
    }
    return Array.from(map.entries())
      .map(([sender, list]) => ({
        sender,
        items: [...list].sort((a, b) => a.timestampMs - b.timestampMs),
        latest: [...list].sort((a, b) => b.timestampMs - a.timestampMs)[0],
      }))
      .sort((a, b) => (b.latest?.timestampMs || 0) - (a.latest?.timestampMs || 0));
  }, [messages]);

  const activeThread = activeSender
    ? threads.find((t) => t.sender === activeSender) || null
    : null;

  const handleCopyCode = (msg: DeviceSmsMessage) => {
    if (!msg.code) return;
    navigator.clipboard?.writeText(msg.code).catch(() => {});
    setCopiedId(msg.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const formatTime = (ms: number) =>
    new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

  // =========================================================================
  // THREAD DETAIL VIEW
  // =========================================================================
  if (activeThread) {
    if (isAndroidStyle) {
      // Android Messages Thread UI (matches screenshot)
      return (
        <div className="h-full w-full bg-[#121417] text-white flex flex-col select-none">
          <div className="pt-11 pb-3 px-4 bg-[#191c20] border-b border-white/5 flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setActiveSender(null)}
              className="p-1.5 rounded-full hover:bg-white/10 text-zinc-200 cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="w-9 h-9 rounded-full bg-emerald-600/90 flex items-center justify-center font-bold text-sm text-white shrink-0">
              {activeThread.sender.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <h2 className="text-[15px] font-semibold truncate">{activeThread.sender}</h2>
                <ShieldCheck className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              </div>
              <p className="text-[11px] text-zinc-400 truncate">SMS message</p>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-5 space-y-4">
            {activeThread.items.map((msg) => (
              <div key={msg.id} className="space-y-2">
                <div className="text-center text-[11px] text-zinc-400 font-medium">
                  {formatTime(msg.timestampMs)}
                </div>
                <div className="flex items-start gap-2.5 max-w-[90%]">
                  <div className="bg-[#23262b] rounded-3xl px-4 py-3.5 text-[14px] leading-relaxed text-zinc-100 whitespace-pre-line shadow-sm">
                    {msg.body}
                    {msg.code && (
                      <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between gap-2">
                        <span className="text-[12px] font-mono text-sky-300 font-semibold">
                          Code: {msg.code}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyCode(msg)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sky-500/20 text-sky-300 text-[11px] font-semibold cursor-pointer active:scale-95 transition"
                        >
                          {copiedId === msg.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                          {copiedId === msg.id ? 'Copied' : 'Copy code'}
                        </button>
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteSmsMessage(msg.id)}
                    className="mt-2 p-1.5 rounded-full text-zinc-500 hover:text-rose-400 hover:bg-white/5 cursor-pointer shrink-0"
                    title="Delete message"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="px-4 pb-6 pt-3 bg-[#121417] shrink-0">
            <div className="rounded-3xl bg-[#1e2126] border border-white/5 px-4 py-3 flex items-start gap-2.5 text-[12px] text-zinc-300">
              <Info className="w-4 h-4 text-zinc-400 shrink-0 mt-0.5" />
              <span>Sender can&apos;t accept replies. Contact them directly.</span>
            </div>
          </div>
        </div>
      );
    }

    // iOS iMessage Thread UI
    return (
      <div className="h-full w-full bg-black text-white flex flex-col select-none">
        <div className="pt-11 pb-3 px-4 bg-[#1c1c1e]/95 backdrop-blur-xl border-b border-white/10 flex flex-col items-center relative shrink-0">
          <button
            type="button"
            onClick={() => setActiveSender(null)}
            className="absolute left-3 bottom-3.5 flex items-center gap-0.5 text-[#0a84ff] text-[14px] font-medium cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center font-bold text-base shadow">
            {activeThread.sender.charAt(0).toUpperCase()}
          </div>
          <div className="flex items-center gap-1 mt-1">
            <span className="text-[12px] font-semibold text-white">{activeThread.sender}</span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-5 space-y-4">
          {activeThread.items.map((msg) => (
            <div key={msg.id} className="space-y-1.5">
              <div className="text-center text-[10px] text-zinc-500 font-medium">
                Text Message · {formatTime(msg.timestampMs)}
              </div>
              <div className="flex items-end gap-2 max-w-[85%]">
                <div className="bg-[#262629] rounded-[20px] rounded-bl-[6px] px-4 py-2.5 text-[14px] leading-snug text-white whitespace-pre-line">
                  {msg.body}
                  {msg.code && (
                    <div className="mt-2.5 pt-2 border-t border-white/10 flex items-center justify-between gap-3">
                      <span className="text-[12px] font-mono text-[#0a84ff] font-semibold">
                        {msg.code}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyCode(msg)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0a84ff]/20 text-[#4da3ff] text-[11px] font-semibold cursor-pointer active:scale-95 transition"
                      >
                        {copiedId === msg.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        {copiedId === msg.id ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => deleteSmsMessage(msg.id)}
                  className="p-1.5 rounded-full text-zinc-600 hover:text-rose-400 cursor-pointer shrink-0"
                  title="Delete"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="px-4 pb-6 pt-2.5 border-t border-white/10 bg-[#1c1c1e]/70 text-center text-[11px] text-zinc-500 shrink-0">
          This sender does not support replies.
        </div>
      </div>
    );
  }

  // =========================================================================
  // INBOX LIST VIEW (iMessage for iOS / Messages for Android)
  // =========================================================================
  return (
    <div
      className={`h-full w-full flex flex-col select-none ${
        isAndroidStyle ? 'bg-[#121417] text-white' : 'bg-black text-white'
      }`}
    >
      <div className="pt-12 pb-3 px-5 shrink-0">
        <h1 className={`${isAndroidStyle ? 'text-[22px] font-semibold' : 'text-[28px] font-bold tracking-tight'}`}>
          Messages
        </h1>
      </div>

      <div className="flex-1 overflow-y-auto px-3 pb-8">
        {threads.length === 0 ? (
          <div className="h-full min-h-[340px] flex flex-col items-center justify-center text-center px-6">
            <div
              className={`w-14 h-14 rounded-full flex items-center justify-center mb-3 ${
                isAndroidStyle ? 'bg-[#1f2329] text-zinc-500' : 'bg-zinc-900 text-zinc-500'
              }`}
            >
              <MessageSquare className="w-7 h-7" />
            </div>
            <p className="text-sm font-semibold text-zinc-300">No Messages</p>
            <p className="text-xs text-zinc-500 mt-1">
              Incoming text messages will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-white/5">
            {threads.map((t) => (
              <button
                key={t.sender}
                type="button"
                onClick={() => {
                  markAllSmsRead();
                  setActiveSender(t.sender);
                }}
                className={`w-full flex items-center gap-3 px-3 py-3 text-left transition cursor-pointer ${
                  isAndroidStyle ? 'hover:bg-white/5 rounded-2xl' : 'hover:bg-zinc-900/70'
                }`}
              >
                <div className="w-11 h-11 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center font-bold text-base text-white shrink-0">
                  {t.sender.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[14.5px] font-semibold text-white truncate">
                      {t.sender}
                    </span>
                    <span className="text-[11px] text-zinc-400 shrink-0 tabular-nums">
                      {formatTime(t.latest.timestampMs)}
                    </span>
                  </div>
                  <p className="text-[12.5px] text-zinc-400 line-clamp-2 mt-0.5 leading-snug">
                    {t.latest.body.replace(/\n/g, ' ')}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
