/** Reads "9 AM to 5 PM, all days". Anything it is not sure of gives null, and then no "open now" is shown. */
export function readHours(text: string) {
  const times = [...text.matchAll(/(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)/gi)].map(([, h, m, half]) =>
    ((Number(h) % 12) + (half.toLowerCase() === "pm" ? 12 : 0)) * 60 + Number(m ?? 0));
  if (times.length !== 2 || times[1] <= times[0] || !/all days|every day|daily|all week/i.test(text)) return null;
  return { from: times[0], to: times[1] };
}

export const clock = (minutes: number) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "AM" : "PM"}`;
};

/** Minutes since midnight in Delhi, wherever the phone is. */
export function nowInDelhi() {
  const [h, m] = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .format(new Date()).split(":").map(Number);
  return h * 60 + m;
}
