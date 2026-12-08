"use client";

import { ChatConversationItem, ChatMessageItem, ChatParticipant } from "@/lib/api";
import { Avatar, Card, Chip } from "@/components/ui";
import { ChevronLeft, Flag, MessageCircle, RefreshCw } from "lucide-react";

const formatTime = (dateStr?: string) => {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

const formatDateLabel = (dateStr?: string) => {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
};

const getParticipantName = (p?: ChatParticipant | null) => {
  if (!p) return "Unknown User";
  const name = `${p.firstName || ""}`.trim() ? `${p.firstName || ""} ${p.lastName || ""}`.trim() : "";
  return name || p.email || p.mobile || "User";
};

const getParticipantAvatar = (p?: ChatParticipant | null) => {
  if (p && p.image) return p.image;
  return undefined;
};

export interface ChatMessageViewerProps {
  selectedConversation: ChatConversationItem | null;
  messages: ChatMessageItem[];
  loading: boolean;
  onClearSelected: () => void;
}

export default function ChatMessageViewer({
  selectedConversation,
  messages,
  loading,
  onClearSelected,
}: ChatMessageViewerProps) {
  // Determine Participant 1 (left) and Participant 2 (right)
  const participant1 = selectedConversation?.participants?.[0] || null;
  const participant2 = selectedConversation?.participants?.[1] || null;

  return (
    <Card className="flex-1 flex flex-col p-0 overflow-hidden min-w-0 min-h-[440px] sm:min-h-[520px] lg:min-h-[580px]">
      {!selectedConversation ? (
        <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-12 text-center text-[var(--ink-3)] space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-[var(--ember-soft)] border border-[var(--ember-2)] flex items-center justify-center text-[var(--ember)] mb-1 shadow-sm">
            <MessageCircle size={32} />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-[var(--ink)]">Select a Conversation</h3>
            <p className="text-xs max-w-md text-[var(--ink-3)] leading-relaxed">
              Click on any conversation from the left panel to inspect real-time user messages, shared properties, attachments, and timestamps.
            </p>
          </div>
        </div>
      ) : (
        <>
          {/* Chat Header */}
          <div className="p-3 sm:p-4 bg-[var(--card-2)] border-b border-[var(--hair)] flex items-start sm:items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={onClearSelected}
              aria-label="Back to conversations"
              className="lg:hidden inline-flex items-center gap-1 px-2 py-1.5 text-xs font-semibold text-[var(--ink-2)] hover:text-[var(--ink)] rounded-lg bg-[var(--card)] border border-[var(--hair)] hover:bg-[var(--canvas-2)] transition-colors shrink-0 mt-0.5 sm:mt-0"
            >
              <ChevronLeft size={16} />
              <span className="hidden sm:inline">Back</span>
            </button>

            <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
              {/* Participant 1 Info */}
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <Avatar
                  name={getParticipantName(participant1)}
                  src={getParticipantAvatar(participant1)}
                  size={34}
                  ring
                  className="shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--ink)] min-w-0">
                    <span className="truncate">{getParticipantName(participant1)}</span>
                    {participant1?.isDeleted && (
                      <Chip tone="rose">Deleted</Chip>
                    )}
                  </div>
                  <div className="text-[10px] text-[var(--ink-3)] font-mono truncate">
                    {participant1?.email || "User A"}
                  </div>
                </div>
              </div>

              <div className="hidden sm:block px-1 text-[var(--ember)] font-extrabold text-sm shrink-0">
                ↔
              </div>

              {/* Participant 2 Info */}
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <Avatar
                  name={getParticipantName(participant2)}
                  src={getParticipantAvatar(participant2)}
                  size={34}
                  ring
                  className="shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--ink)] min-w-0">
                    <span className="truncate">{getParticipantName(participant2)}</span>
                    {participant2?.isDeleted && (
                      <Chip tone="rose">Deleted</Chip>
                    )}
                  </div>
                  <div className="text-[10px] text-[var(--ink-3)] font-mono truncate">
                    {participant2?.email || "User B"}
                  </div>
                </div>
              </div>
            </div>

            {/* <Chip tone="sand">Read-only Monitor</Chip> */}
          </div>

          {/* Chat Message Stream */}
          <div className="flex-1 p-3 sm:p-4 md:p-6 overflow-y-auto space-y-3.5 sm:space-y-4 max-h-[60vh] sm:max-h-[540px] lg:max-h-[500px] min-h-[300px] bg-[var(--canvas-2)]">
            {loading ? (
              <div className="py-16 text-center text-[var(--ink-3)] space-y-3">
                <div className="inline-block animate-spin text-[var(--ember)]">
                  <RefreshCw size={24} />
                </div>
                <p className="text-sm font-medium">Fetching message log...</p>
              </div>
            ) : messages.length === 0 ? (
              <div className="py-16 text-center text-[var(--ink-3)] font-medium">
                <p className="text-sm">No messages found in this conversation.</p>
              </div>
            ) : (
              messages.map((msg, index) => {
                const isLeft = participant1 && msg.senderId === participant1._id;
                const sender = isLeft ? participant1 : participant2;
                const showDateSep =
                  index === 0 ||
                  formatDateLabel(messages[index - 1].createdAt) !== formatDateLabel(msg.createdAt);

                return (
                  <div key={msg._id} className="space-y-4">
                    {/* Date Separator */}
                    {showDateSep && (
                      <div className="flex items-center justify-center my-4">
                        <span className="text-[10.5px] font-semibold uppercase tracking-wider px-3 py-1 rounded-full bg-[var(--card)] border border-[var(--hair-2)] text-[var(--ink-3)] shadow-xs">
                          {formatDateLabel(msg.createdAt)}
                        </span>
                      </div>
                    )}

                    {/* Message Bubble Container */}
                    <div className={`flex items-end gap-2 sm:gap-2.5 ${isLeft ? "justify-start" : "justify-end"}`}>
                      {/* Avatar on Left side */}
                      {isLeft && (
                        <Avatar
                          name={getParticipantName(sender)}
                          src={getParticipantAvatar(sender)}
                          size={28}
                          className="shrink-0"
                        />
                      )}

                      <div className={`max-w-[85%] sm:max-w-[76%] md:max-w-[68%] rounded-2xl p-3 sm:p-3.5 shadow-sm space-y-2 min-w-0 ${isLeft
                        ? "bg-[var(--card)] border border-[var(--hair-2)] text-[var(--ink)] rounded-bl-none"
                        : "bg-[var(--navy)] text-white border border-[var(--navy-2)] rounded-br-none"
                        }`}>
                        {/* Sender Tag */}
                        <div className={`text-[10px] font-bold tracking-wider uppercase truncate ${isLeft ? "text-[var(--ember)]" : "text-[var(--ember-3)]"
                          }`}>
                          {getParticipantName(sender)}
                        </div>

                        {/* Deleted Message */}
                        {msg.isDeleted ? (
                          <p className="text-xs italic opacity-75 flex items-center gap-1.5">
                            <Flag size={12} /> This message was deleted
                          </p>
                        ) : (
                          <>
                            {/* Text Message */}
                            {msg.text && <p className="text-xs leading-relaxed whitespace-pre-wrap break-words font-normal">{msg.text}</p>}

                            {/* Image Message */}
                            {msg.type === "image" && msg.attachment?.url && (
                              <div className="rounded-xl overflow-hidden border border-[var(--hair)] mt-1">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={msg.attachment.url}
                                  alt={msg.attachment.name || "Attachment"}
                                  className="max-h-60 w-full object-cover"
                                />
                              </div>
                            )}

                            {/* Property Payload Card */}
                            {msg.type === "property" && msg.property && (
                              <div className="mt-2 p-2.5 rounded-xl bg-[var(--card-2)] border border-[var(--hair)] flex items-center gap-3 text-[var(--ink)]">
                                {msg.property.image && (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={msg.property.image}
                                    alt={msg.property.title}
                                    className="w-14 h-14 rounded-lg object-cover flex-shrink-0"
                                  />
                                )}
                                <div className="min-w-0 flex-1">
                                  <div className="text-xs font-semibold text-[var(--ink)] truncate">
                                    {msg.property.title}
                                  </div>
                                  {msg.property.rent !== undefined && (
                                    <div className="text-xs font-mono text-[var(--ember)] font-bold mt-0.5">
                                      ₹{msg.property.rent.toLocaleString()}/mo
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}

                            {/* Flatmate Post Payload Card */}
                            {msg.type === "flatmate-post" && msg.flatmate && (
                              <div className="mt-2 p-2.5 rounded-xl bg-[var(--card-2)] border border-[var(--hair)] flex items-center gap-3 text-[var(--ink)]">
                                {msg.flatmate.image && (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={msg.flatmate.image}
                                    alt={msg.flatmate.title}
                                    className="w-14 h-14 rounded-lg object-cover flex-shrink-0"
                                  />
                                )}
                                <div className="min-w-0 flex-1">
                                  <div className="text-xs font-semibold text-[var(--ink)] truncate">
                                    {msg.flatmate.title}
                                  </div>
                                  {msg.flatmate.budget !== undefined && (
                                    <div className="text-xs font-mono text-[var(--ember)] font-bold mt-0.5">
                                      Budget: ₹{msg.flatmate.budget.toLocaleString()}
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                          </>
                        )}

                        {/* Footer Timestamp & Status */}
                        <div className={`flex items-center justify-end gap-1.5 text-[10px] pt-1 ${isLeft ? "text-[var(--ink-4)]" : "text-slate-300"
                          }`}>
                          <span>{formatTime(msg.createdAt)}</span>
                          <span className="capitalize">({msg.status})</span>
                        </div>
                      </div>

                      {/* Avatar on Right side */}
                      {!isLeft && (
                        <Avatar
                          name={getParticipantName(sender)}
                          src={getParticipantAvatar(sender)}
                          size={28}
                          className="shrink-0"
                        />
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </>
      )}
    </Card>
  );
}
