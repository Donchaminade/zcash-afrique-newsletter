export type OutboundEmail = {
  to: string;
  subject: string;
  html: string;
  text?: string;
  fromName: string;
  fromEmail: string;
  replyTo?: string;
  unsubscribeUrl: string;
  previewText?: string;
};

export type SendResult = {
  ok: boolean;
  provider: string;
  messageId?: string;
  error?: string;
  simulated?: boolean;
};

export interface EmailProvider {
  id: string;
  label: string;
  send(message: OutboundEmail): Promise<SendResult>;
}
