import { useState } from "react";

/**
 * Round avatar: a photo when src is an image URL, otherwise initials. With src "initials"
 * the initials come from `name` (the card title); any other text in src is the name itself.
 */
export function Avatar({ src, name }: { src: string; name: string }) {
    const [failed, setFailed] = useState(false);
    const isImg = /^(https?:\/\/|data:image\/)/i.test(src.trim());
    const who = isImg || /^initials$/i.test(src.trim()) ? name : src;
    const initials = who.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "?";
    return isImg && !failed
        ? <img className="la-avatar" src={src.trim()} alt={who} onError={() => setFailed(true)} />
        : <span className="la-avatar" role="img" aria-label={who}>{initials}</span>;
}
