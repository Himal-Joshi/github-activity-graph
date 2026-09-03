const GITHUB_API = "https://api.github.com/graphql";

const GRAPHQL_QUERY = `
query ContributionCalendar($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    login
    name
    contributionsCollection(from: $from, to: $to) {
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
          }
        }
      }
    }
  }
}`;

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function hexColor(value, fallback) {
  const v = String(value || "").replace(/^#/, "");
  return /^[0-9a-fA-F]{3,8}$/.test(v) ? `#${v}` : fallback;
}

function boolParam(value, fallback) {
  if (value == null) return fallback;
  return !["false", "0", "no"].includes(String(value).toLowerCase());
}

function numberParam(value, fallback, min, max) {
  const n = Number(value);
  return Number.isFinite(n) ? clamp(n, min, max) : fallback;
}

function escapeXml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function dateOnlyUTC(d) {
  return d.toISOString().slice(0, 10);
}

function getLastDays(days = 31) {
  const today = new Date();
  const result = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(
      today.getUTCFullYear(),
      today.getUTCMonth(),
      today.getUTCDate() - i
    ));
    result.push(dateOnlyUTC(d));
  }
  return result;
}

function smoothPath(points) {
  if (points.length < 2) return "";
  let path = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;

  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] || points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] || p2;

    const tension = 6;
    const cp1x = p1.x + (p2.x - p0.x) / tension;
    const cp1y = p1.y + (p2.y - p0.y) / tension;
    const cp2x = p2.x - (p3.x - p1.x) / tension;
    const cp2y = p2.y - (p3.y - p1.y) / tension;

    path += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return path;
}

function makeSvg({
  username,
  title,
  values,
  dates,
  bg,
  text,
  line,
  point,
  areaColor,
  area,
  hideBorder,
  radius
}) {
  const width = 1200;
  const height = 360;

  const left = 72;
  const right = 24;
  const top = 70;
  const bottom = 62;

  const plotW = width - left - right;
  const plotH = height - top - bottom;
  const baseline = top + plotH;

  const maxValue = Math.max(...values, 0);
  const yMax = Math.max(2, Math.ceil(maxValue / 2) * 2);
  const yTicks = [];
  for (let v = 0; v <= yMax; v += 2) yTicks.push(v);

  const x = (i) => left + (i * plotW) / (values.length - 1 || 1);
  const y = (v) => baseline - (v / yMax) * plotH;

  const points = values.map((v, i) => ({
    x: x(i),
    y: y(v)
  }));

  const linePath = smoothPath(points);
  const areaPath = `${linePath} L ${points.at(-1).x.toFixed(2)} ${baseline.toFixed(2)} L ${points[0].x.toFixed(2)} ${baseline.toFixed(2)} Z`;

  const grid = yTicks.map((v) => {
    const yy = y(v);
    return `
      <line x1="${left}" y1="${yy}" x2="${width - right}" y2="${yy}"
            stroke="${text}" stroke-opacity="0.18" stroke-width="2"
            stroke-dasharray="2 5" />
      <text x="${left - 12}" y="${yy + 6}" text-anchor="end"
            fill="${text}" fill-opacity="0.9" font-size="16"
            font-family="Arial, Helvetica, sans-serif">${v}</text>`;
  }).join("");

  const verticalGrid = dates.map((_, i) => `
    <line x1="${x(i)}" y1="${top}" x2="${x(i)}" y2="${baseline}"
          stroke="${text}" stroke-opacity="0.13" stroke-width="2"
          stroke-dasharray="2 5" />`).join("");

  const xLabels = dates.map((date, i) => `
    <text x="${x(i)}" y="${baseline + 31}" text-anchor="middle"
          fill="${text}" fill-opacity="0.9" font-size="15"
          font-family="Arial, Helvetica, sans-serif">${i + 1}</text>`).join("");

  const dots = points.map((p, i) => `
    <circle cx="${p.x}" cy="${p.y}" r="5.5" fill="${point}" stroke="${bg}" stroke-width="2">
      <title>${dateLabel(dates[i])}: ${values[i]} contribution${values[i] === 1 ? "" : "s"}</title>
    </circle>`).join("");

  const border = hideBorder ? "" :
    `<rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="${radius}"
       fill="none" stroke="${text}" stroke-opacity="0.25" />`;

  const areaMarkup = area
    ? `<path d="${areaPath}" fill="${areaColor}" fill-opacity="0.20" stroke="none" />`
    : "";

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"
     viewBox="0 0 ${width} ${height}" role="img"
     aria-label="${escapeXml(title)}">
  <rect width="${width}" height="${height}" rx="${radius}" fill="${bg}" />
  ${border}

  <text x="${width / 2}" y="37" text-anchor="middle"
        fill="${line}" font-size="21" font-weight="700"
        font-family="Arial, Helvetica, sans-serif">${escapeXml(title)}</text>

  ${grid}
  ${verticalGrid}

  <text x="25" y="${top + plotH / 2}" text-anchor="middle"
        fill="${line}" font-size="16" font-weight="700"
        font-family="Arial, Helvetica, sans-serif"
        transform="rotate(-90 25 ${top + plotH / 2})">Contributions</text>

  <text x="${width / 2}" y="${height - 12}" text-anchor="middle"
        fill="${line}" font-size="16" font-weight="700"
        font-family="Arial, Helvetica, sans-serif">Days</text>

  ${areaMarkup}
  <path d="${linePath}" fill="none" stroke="${line}" stroke-width="4.5"
        stroke-linecap="round" stroke-linejoin="round" />
  ${dots}
  ${xLabels}
</svg>`;

  function dateLabel(iso) {
    return new Intl.DateTimeFormat("en", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC"
    }).format(new Date(`${iso}T00:00:00Z`));
  }
}

async function getContributions(username, token) {
  const now = new Date();
  const from = new Date(now);
  from.setUTCDate(from.getUTCDate() - 400);

  const response = await fetch(GITHUB_API, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "himal-github-activity-graph"
    },
    body: JSON.stringify({
      query: GRAPHQL_QUERY,
      variables: {
        login: username,
        from: from.toISOString(),
        to: now.toISOString()
      }
    })
  });

  if (!response.ok) {
    throw new Error(`GitHub API returned HTTP ${response.status}`);
  }

  const body = await response.json();

  if (body.errors?.length) {
    throw new Error(body.errors.map((e) => e.message).join("; "));
  }

  if (!body.data?.user) {
    throw new Error(`GitHub user "${username}" was not found`);
  }

  const days = body.data.user.contributionsCollection.contributionCalendar.weeks
    .flatMap((week) => week.contributionDays);

  const map = new Map(days.map((d) => [d.date, d.contributionCount]));
  const dates = getLastDays(31);
  const values = dates.map((d) => map.get(d) ?? 0);

  return { dates, values };
}

function sendSvg(res, svg, cacheSeconds = 21600) {
  res.statusCode = 200;
  res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
  res.setHeader("Cache-Control", `public, s-maxage=${cacheSeconds}, stale-while-revalidate=86400`);
  res.setHeader("CDN-Cache-Control", `public, s-maxage=${cacheSeconds}, stale-while-revalidate=86400`);
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.end(svg);
}

module.exports = async (req, res) => {
  if (req.method !== "GET") {
    res.statusCode = 405;
    res.setHeader("Allow", "GET");
    return res.end("Method Not Allowed");
  }

  const username = String(req.query?.username || "Himal-Joshi").trim();

  if (!/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37})$/.test(username)) {
    res.statusCode = 400;
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    return res.end("Invalid GitHub username.");
  }

  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    res.statusCode = 500;
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    return res.end("GITHUB_TOKEN is not configured.");
  }

  const radius = numberParam(req.query?.radius, 16, 0, 40);
  const bg = hexColor(req.query?.bg_color, "#000000");
  const text = hexColor(req.query?.color, "#ffffff");
  const line = hexColor(req.query?.line, "#F5C518");
  const point = hexColor(req.query?.point, "#F5C518");
  const areaColor = hexColor(req.query?.area_color, "#F5C518");
  const area = boolParam(req.query?.area, true);
  const hideBorder = boolParam(req.query?.hide_border, true);
  const title = String(
    req.query?.custom_title || `${username}'s Contribution Graph`
  ).slice(0, 100);

  try {
    const { dates, values } = await getContributions(username, token);

    const svg = makeSvg({
      username,
      title,
      values,
      dates,
      bg,
      text,
      line,
      point,
      areaColor,
      area,
      hideBorder,
      radius
    });

    return sendSvg(res, svg);
  } catch (error) {
    console.error(error);
    res.statusCode = 502;
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    return res.end("Unable to fetch GitHub contribution data.");
  }
};
