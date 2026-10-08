import styles from "./Avatar.module.css";

const HUES = [345, 22, 268, 190, 150, 40, 320, 210];

function hueFor(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return HUES[h % HUES.length];
}

export default function Avatar({ name, size = 36, ghost = false }: { name: string; size?: number; ghost?: boolean }) {
  const initial = name.trim().charAt(0).toLocaleUpperCase("tr-TR") || "?";
  const hue = hueFor(name);
  return (
    <span
      className={`${styles.avatar} ${ghost ? styles.ghost : ""}`}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.42,
        background: ghost ? undefined : `linear-gradient(135deg, hsl(${hue} 85% 78%), hsl(${(hue + 30) % 360} 85% 70%))`,
      }}
      title={ghost ? "Partnerini davet et" : name}
      aria-hidden
    >
      {initial}
    </span>
  );
}
