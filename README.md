# Self-Hosted GitHub Activity Graph

A small Vercel Node.js function that fetches GitHub contribution data through the GraphQL API and renders a custom SVG activity graph.

It is designed to reproduce the look of the classic:

`github-readme-activity-graph.vercel.app`

style while keeping the renderer under your control.

## Features

- GitHub GraphQL `contributionsCollection`
- Last 31 contribution days
- Smooth SVG curve
- Yellow `#F5C518` line and points
- Black `#000000` background
- White labels
- Filled area
- Dotted grid
- Rounded corners
- HTTP/CDN caching
- No database required
- No frontend framework required
- Works directly inside GitHub README files

## 1. Create a GitHub token

Create a GitHub Personal Access Token and use it only as a server-side environment variable.

Do **not** put the token in your README, JavaScript sent to browsers, or public repository files.

For a public profile graph, keep the token's permissions as minimal as GitHub allows for your use case. If you later want private contribution data, the token must have the appropriate access.

## 2. Configure Vercel

Create a new Vercel project from this repository.

Then add:

```text
GITHUB_TOKEN=your_token_here
```

in:

`Vercel → Project → Settings → Environment Variables`

Redeploy after adding/changing the variable.

## 3. Test

After deployment:

```text
https://YOUR-PROJECT.vercel.app/api/graph?username=Himal-Joshi
```

The endpoint returns SVG directly.

## 4. Put it in your GitHub README

### Recommended Interactive Embed (Clickable)

Wrap the graph image in a link pointing to your API endpoint so visitors can click to view the interactive hover graph:

```html
<div align="center">
  <a href="https://YOUR-PROJECT.vercel.app/api/graph?username=Himal-Joshi&radius=16&bg_color=000000&color=ffffff&line=F5C518&point=F5C518&area_color=F5C518&hide_border=true&area=true">
    <img
      src="https://YOUR-PROJECT.vercel.app/api/graph?username=Himal-Joshi&radius=16&bg_color=000000&color=ffffff&line=F5C518&point=F5C518&area_color=F5C518&hide_border=true&area=true"
      height="300"
      alt="Activity Graph"
      title="Click to view interactive activity graph"
    />
  </a>
</div>
```

> **Note on GitHub README Interaction**:
> GitHub READMEs render all images using `<img>` tags via GitHub's Camo proxy. Under web standards (W3C SVG Integration Specification), browsers isolate `<img>` tags and disable internal mouse events and scripts.
> To experience the full interactive graph—including progressive fill from Day 1 to the hovered point, vertical guide line, point highlight, and tooltips—visitors click the graph in your README to open the standalone SVG.



## Supported query parameters

| Parameter | Example | Default |
|---|---|---|
| `username` | `Himal-Joshi` | `Himal-Joshi` |
| `radius` | `16` | `16` |
| `bg_color` | `000000` | `000000` |
| `color` | `ffffff` | `ffffff` |
| `line` | `F5C518` | `F5C518` |
| `point` | `F5C518` | `F5C518` |
| `area_color` | `F5C518` | `F5C518` |
| `hide_border` | `true` | `true` |
| `area` | `true` | `true` |
| `custom_title` | `Himal Joshi's Contribution Graph` | `<username>'s Contribution Graph` |

## Caching

The function sends:

```text
Cache-Control:
public, s-maxage=21600, stale-while-revalidate=86400
```

That means Vercel/CDN can serve the graph from cache for about 6 hours and revalidate stale content in the background.

This avoids making a GitHub GraphQL request every time someone opens your README.

## Local development

Install Vercel CLI:

```bash
npm i -g vercel
```

Create `.env`:

```text
GITHUB_TOKEN=your_token_here
```

Then:

```bash
vercel dev
```

Open:

```text
http://localhost:3000/api/graph?username=Himal-Joshi
```

## Architecture

```text
GitHub README
      |
      | <img src=".../api/graph">
      v
Vercel CDN / Function
      |
      | GraphQL
      v
GitHub API
      |
      v
Contribution Calendar
      |
      v
SVG Renderer
      |
      v
SVG response
```
