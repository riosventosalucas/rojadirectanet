import sharp from "sharp";
let seed = 16;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let svg = `<svg width="1800" height="660" viewBox="0 0 900 330" xmlns="http://www.w3.org/2000/svg"><defs>
<linearGradient id="sky" x2="0" y2="1"><stop stop-color="#031931"/><stop offset=".65" stop-color="#094069"/><stop offset="1" stop-color="#14899b"/></linearGradient>
<linearGradient id="grass" x2="0" y2="1"><stop stop-color="#0b858e"/><stop offset="1" stop-color="#032238"/></linearGradient>
<radialGradient id="light"><stop stop-color="white"/><stop offset=".12" stop-color="#abf6ff" stop-opacity=".85"/><stop offset=".38" stop-color="#27c4ff" stop-opacity=".46"/><stop offset="1" stop-color="#1687e9" stop-opacity="0"/></radialGradient>
<radialGradient id="shade"><stop stop-color="#00142c" stop-opacity=".95"/><stop offset="1" stop-color="#00142c" stop-opacity="0"/></radialGradient>
</defs><rect width="900" height="330" fill="url(#sky)"/>`;
for (let i = 0; i < 550; i++)
  svg += `<circle cx="${rand() * 900}" cy="${rand() * 248}" r="${rand() * 0.95}" fill="#91e4ff" opacity="${rand() * 0.5}"/>`;
for (let side = 0; side < 2; side++) {
  svg += `<g transform="${side ? "translate(900 0) scale(-1 1)" : ""}"><path d="M0 146 Q180 237 451 229V288H0Z" fill="#041932"/>`;
  for (let i = 0; i < 19; i++) {
    let y = 152 + i * 6.7;
    svg += `<path d="M0 ${y} Q170 ${235 + i * 2} 451 ${231 + i * 2.6}" fill="none" stroke="${i % 7 === 0 ? "#32b1e4" : "#17426a"}" opacity=".7" stroke-width="${i % 7 === 0 ? 2 : 1}"/>`;
  }
  for (let i = 0; i < 3900; i++) {
    let x = rand() * 450,
      y = 158 + 87 * (1 - (1 - x / 450) ** 2);
    svg += `<circle cx="${x}" cy="${y + rand() * (277 - y)}" r="${rand() * 1.35}" fill="${rand() < 0.15 ? "#f0fffe" : "#32bcef"}" opacity="${rand() * 0.85}"/>`;
  }
  for (let i = 0; i < 40; i++) {
    let x = i * 11,
      y = 143 + 82 * (1 - (1 - x / 450) ** 2);
    svg += `<ellipse cx="${x}" cy="${y}" rx="23" ry="18" fill="url(#light)" opacity=".63"/><circle cx="${x}" cy="${y}" r="1.9" fill="white"/>`;
  }
  svg += `<path d="M74 97L61 175h13l4-78" fill="#051d35"/><g transform="translate(79 93) rotate(-24)"><rect x="-48" y="-14" width="96" height="28" fill="#386f9d"/><ellipse rx="190" ry="134" fill="url(#light)"/>`;
  for (let i = -6; i <= 6; i++)
    for (let j = -1; j <= 1; j++)
      svg += `<circle cx="${i * 7}" cy="${j * 8}" r="3" fill="white"/>`;
  svg += "</g></g>";
}
svg += '<rect y="278" width="900" height="52" fill="url(#grass)"/>';
for (let i = -6; i < 6; i += 2)
  svg += `<path d="M${450 + i * 78} 278h78l${(i + 1) * 62} 52h-140Z" fill="#00283c" opacity=".24"/>`;
svg +=
  '<path d="M0 285H900 M450 278V330" stroke="#5cc3c7" opacity=".6"/><ellipse cx="450" cy="300" rx="141" ry="13" stroke="#5cc3c7" opacity=".5" fill="none"/><ellipse cx="450" cy="156" rx="490" ry="262" fill="url(#shade)"/></svg>';
await sharp(Buffer.from(svg))
  .webp({ quality: 94 })
  .toFile("public/stadium.webp");
