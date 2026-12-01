# CrepMC.github.io

A personal site and blog built with plain HTML, CSS, and JavaScript. GitHub Pages serves static files. Node.js is used only to build the search index.

```text
index.html                  # Homepage and intro
404.html                    # GitHub Pages error page
blog/index.html             # /blog/
Search/index.html           # /Search/
assets/
  css/                      # Shared and page styles
  js/blog-posts.js          # Blog posts and their slugs
  js/discord-profile.js     # Profile, presence, and activity
  js/header-search.js       # Search suggestions
  images/                   # Favicon, landscape, and images
  video/intro.mp4           # Local intro video
search-index.json           # Search index for local previews
tools/build-search.mjs      # Search index generator
.github/workflows/build-search.yml
```

## GitHub Pages

In **CrepMC/CrepMC.github.io**, choose **Settings → Pages → Build and deployment → Source → GitHub Actions**. After pushing to `main`, you can start **Actions → Update search and deploy Pages → Run workflow**. The workflow also runs on pushes to `main` and is scheduled for 00:17 Vietnam time each day. [GitHub Pages documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site#publishing-with-a-custom-github-actions-workflow)

The workflow generates `search-index.json` inside the site artifact. It uploads and deploys the static files with GitHub's Pages actions. Its index job uses `GITHUB_TOKEN` to read public repositories. The deployment job publishes through Pages without writing commits to `main`. [GitHub token documentation](https://docs.github.com/en/actions/concepts/security/github_token)

## Search

The home and blog headers suggest up to five pages from `/search-index.json`. Press Enter to open the highlighted result or run the full search when no result is selected. The search page supports accent-insensitive matching and repository filters.

The index includes first-party pages, blog posts, and verified public HTML pages from the owner's GitHub Pages projects. Project titles come from the source pages in their original languages. Pages reachable only through a JavaScript router may not appear in the index.

Serve the repository root over HTTP for local previews. Run `node tools/build-search.mjs` with Node.js 24 to refresh the index, or pass `--local-only` to index the main site without calling GitHub. Run `node --test tools/search.test.mjs` to test search.

## Discord and intro

The profile reads the public Lanyard endpoint in the homepage's `data-discord-endpoint` attribute. It checks for changes every 30 seconds while the tab is active. [Lanyard API](https://github.com/Phineas/lanyard#api-docs)

The intro loads `assets/video/intro.mp4` completely before playback. It stretches to fill the viewport and displays **Skip intro** below the progress bar after five seconds. The intro plays once per tab session and opens the homepage if downloading or playback fails.

The local landscape and leaf images are copies of the [CodePen assets already used by the site](https://s3-us-west-2.amazonaws.com/s.cdpn.io/125707/sidebar-bg.png).
