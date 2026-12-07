/** What to save for something shared from another app: its link and any text that came with it. */
export const inputFromShare = (shared: {
  text?: string | null;
  webUrl?: string | null;
}) => {
  const text = shared.text?.trim() ?? "";
  const url = shared.webUrl?.trim() ?? "";
  if (!url || text.includes(url)) return text || url;
  return text ? `${text}\n${url}` : url;
};
