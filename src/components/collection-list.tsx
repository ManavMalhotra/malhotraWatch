import Link from "next/link";
import type { Collection } from "@/lib/types";
import { NoPhoto } from "./no-photo";

export function CollectionList({ collections }: { collections: Collection[] }) {
  return (
    <ul className={`collections${collections.length % 2 ? " is-odd" : ""}`}>
      {collections.map((c) => (
        <li key={c.id}>
          <Link href={`/collections/${c.slug}`}>
            <span className="collection-photo">
              {c.cover ? <img src={`/img/${c.cover}-s`} alt="" loading="lazy" /> : <NoPhoto />}
            </span>
            <span className="collection-title">{c.title}</span>
            <span className="muted">{c.total} {c.total === 1 ? "watch" : "watches"}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
