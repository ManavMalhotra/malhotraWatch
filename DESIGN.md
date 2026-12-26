# Design

**Black is printed. Blue moves.** A white page and black print, like a dial. Blue marks what can be tapped, and the hand on the minute track. Nothing else has a colour.

- **Minute track** (`track.tsx`): the one ornament. It only measures something true: the shop's day, the photo in view, a size in millimetres.
- **Matched dials** (`photo.tsx`, `frame.ts`): the dial's place is stored with the main photo, so every watch shows at the same size whoever took it. `find-dial.ts` finds it; the admin can move the ring.
- **Type:** Anek Latin (Ek Type, OFL), our own small files because they hold the ₹ sign. Wide cut for headings, normal cut for the rest. The admin uses the phone's own font.
- **Shape:** square corners, no shadows, no gradients. Photos edge to edge with 2px between them. Lines, not boxes.
- **Thumb first:** on phones the actions are in a bar at the bottom: Watches, Search, Visit, Cart, Ask us. A watch page has one bar instead: price and "Ask on WhatsApp". Filters open upwards from the bar.
- **Motion** (`motion.css`, `motion.ts`): answers a tap or explains a change. Nothing moves because a page loaded or was scrolled. All of it respects "reduce motion".
- **Words:** plain. No claim that the family has not confirmed. No countdowns, no "only 1 left", no invented reviews.
- **Tap areas** at least 44px, text contrast at least 4.5 to 1, smallest text 13px and only under the signs in the bar.
