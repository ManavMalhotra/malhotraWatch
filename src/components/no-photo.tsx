export function NoPhoto() {
  return (
    <span className="no-photo">
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="32" /><path d="M50 30v20l12 8M38 20l3-16h18l3 16M38 80l3 16h18l3-16" />
      </svg>
      Ask us for a photo
    </span>
  );
}
