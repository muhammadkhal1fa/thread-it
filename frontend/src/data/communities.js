// Placeholder community data until the backend exposes a community detail + posts endpoint.
// Field names match the rest of the frontend (e.g. CompactPostCard & SearchResultRows).

function makeBannerSvg(colorA, colorB, label) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="220" viewBox="0 0 1200 220">
    <defs>
      <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${colorA}"/>
        <stop offset="100%" stop-color="${colorB}"/>
      </linearGradient>
    </defs>
    <rect width="1200" height="220" fill="url(#g)"/>
    <circle cx="1050" cy="40" r="140" fill="rgba(255,255,255,0.08)"/>
    <circle cx="920" cy="190" r="90" fill="rgba(255,255,255,0.06)"/>
    <text x="64" y="130" fill="rgba(255,255,255,0.18)" font-family="system-ui, sans-serif" font-size="72" font-weight="800">${label}</text>
  </svg>`
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg)
}

function makeThumbSvg(colorA, colorB, label) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="288" height="216" viewBox="0 0 288 216">
    <defs>
      <linearGradient id="t" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${colorA}"/>
        <stop offset="100%" stop-color="${colorB}"/>
      </linearGradient>
    </defs>
    <rect width="288" height="216" fill="url(#t)"/>
    <text x="144" y="118" text-anchor="middle" fill="rgba(255,255,255,0.9)" font-family="system-ui, sans-serif" font-size="24" font-weight="700">${label}</text>
  </svg>`
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg)
}

const hoursAgo = (h) => new Date(Date.now() - h * 3600 * 1000).toISOString()
const daysAgo = (d) => new Date(Date.now() - d * 24 * 3600 * 1000).toISOString()

const COMMUNITIES_DATA = {
  programming: {
    name: 'programming',
    banner: makeBannerSvg('#1b2a4a', '#ff4500', 't/programming'),
    pfp: null,
    created_at: '2006-02-28',
    visibility: 'Public',
    weekly_visitors: 1842300,
    weekly_contributions: 42600,
    description:
      'Computer programming news, technical articles, language design discussions, and software engineering deep dives. Keep submissions focused on code and engineering craft.',
    rules: [
      {
        title: 'Keep submissions technical and programming-related',
        description:
          'Posts should include code, architecture analysis, or concrete engineering takeaways rather than generic career advice or memes.',
      },
      {
        title: 'No low-effort self-promotion',
        description:
          'You are welcome to share your own open-source projects or blog posts, provided you actively participate in discussions and answer technical questions.',
      },
      {
        title: 'Be constructive and respectful',
        description:
          'Critique ideas, benchmarks, and implementations—never attack authors or other community members.',
      },
      {
        title: 'Use descriptive titles',
        description:
          'Avoid clickbait or vague titles. Summarize the core topic of the article or discussion clearly.',
      },
    ],
    posts: [
      {
        post_id: 101,
        author: 'kernel_dev',
        community: 'programming',
        date_of_publish: hoursAgo(3),
        title: 'Why zero-copy parsers are faster than you think: a practical benchmark in Rust and C',
        score: 1842,
        comment_count: 214,
        image: makeThumbSvg('#1b2a4a', '#3b5998', 'Benchmark'),
      },
      {
        post_id: 102,
        author: 'async_enjoyer',
        community: 'programming',
        date_of_publish: hoursAgo(7),
        title: 'Understanding event loops, microtasks, and scheduling fairness across modern runtimes',
        score: 964,
        comment_count: 118,
        image: null,
      },
      {
        post_id: 103,
        author: 'compiler_cat',
        community: 'programming',
        date_of_publish: hoursAgo(14),
        title: 'I built a tiny bytecode VM from scratch in 600 lines of code — here is what surprised me most',
        score: 2410,
        comment_count: 305,
        image: makeThumbSvg('#2d3436', '#ff4500', 'Bytecode VM'),
      },
      {
        post_id: 104,
        author: 'sql_wizard',
        community: 'programming',
        date_of_publish: daysAgo(2),
        title: 'Lessons learned after migrating 40 million rows with zero downtime',
        score: 615,
        comment_count: 89,
        image: null,
      },
    ],
  },
  webdev: {
    name: 'webdev',
    banner: makeBannerSvg('#0045ac', '#00a8e8', 't/webdev'),
    pfp: null,
    created_at: '2009-01-25',
    visibility: 'Public',
    weekly_visitors: 924500,
    weekly_contributions: 19400,
    description:
      'A community dedicated to all things web development: frontend, backend, CSS, accessibility, performance, and modern browser APIs.',
    rules: [
      {
        title: 'Show-off Saturday for personal projects',
        description:
          'Share your portfolios and side projects with context about the stack, challenges solved, and what feedback you are looking for.',
      },
      {
        title: 'Include reproducible context when asking for help',
        description:
          'Provide a minimal snippet, expected behavior, and what you have already tried.',
      },
      {
        title: 'No spam or affiliate links',
        description:
          'Direct links to paid courses, referral codes, or link-farm articles will be removed.',
      },
    ],
    posts: [
      {
        post_id: 201,
        author: 'css_grid_fan',
        community: 'webdev',
        date_of_publish: hoursAgo(2),
        title: 'Subgrid + container queries finally made my responsive card layouts effortless',
        score: 1320,
        comment_count: 142,
        image: makeThumbSvg('#0045ac', '#00a8e8', 'CSS Grid'),
      },
      {
        post_id: 202,
        author: 'vite_speedrun',
        community: 'webdev',
        date_of_publish: hoursAgo(9),
        title: 'How we cut our bundle size by 58% without rewriting the app',
        score: 745,
        comment_count: 93,
        image: null,
      },
      {
        post_id: 203,
        author: 'a11y_first',
        community: 'webdev',
        date_of_publish: daysAgo(1),
        title: 'A practical checklist for keyboard navigation and focus management in modals',
        score: 1680,
        comment_count: 110,
        image: makeThumbSvg('#0f4c81', '#2ecc71', 'A11y'),
      },
    ],
  },
  databases: {
    name: 'databases',
    banner: makeBannerSvg('#1e3c72', '#2a5298', 't/databases'),
    pfp: null,
    created_at: '2010-08-14',
    visibility: 'Public',
    weekly_visitors: 312800,
    weekly_contributions: 6850,
    description:
      'Discussions on relational and non-relational databases, query optimization, indexing internals, distributed consensus, and schema design.',
    rules: [
      {
        title: 'Specify your database engine and version',
        description:
          'Query behavior and indexing strategies vary widely between PostgreSQL, MySQL, SQLite, and NoSQL engines.',
      },
      {
        title: 'Include EXPLAIN output for tuning questions',
        description:
          'Sharing the query plan helps the community give accurate optimization advice.',
      },
      {
        title: 'Stay civil during SQL vs NoSQL debates',
        description:
          'Focus on workload trade-offs rather than dogma.',
      },
    ],
    posts: [
      {
        post_id: 301,
        author: 'btree_enjoyer',
        community: 'databases',
        date_of_publish: hoursAgo(4),
        title: 'Visualizing how B-Tree page splits affect write amplification in PostgreSQL',
        score: 890,
        comment_count: 74,
        image: makeThumbSvg('#1e3c72', '#2a5298', 'B-Tree'),
      },
      {
        post_id: 302,
        author: 'pg_tuner',
        community: 'databases',
        date_of_publish: daysAgo(1),
        title: 'Partial indexes are the most underrated feature in relational databases',
        score: 1120,
        comment_count: 131,
        image: null,
      },
    ],
  },
  uni: {
    name: 'uni',
    banner: makeBannerSvg('#3a1c71', '#d76d77', 't/uni'),
    pfp: null,
    created_at: '2011-09-05',
    visibility: 'Public',
    weekly_visitors: 245000,
    weekly_contributions: 11200,
    description:
      'University life, study strategies, semester projects, exam prep, and surviving group assignments together.',
    rules: [
      {
        title: 'No academic dishonesty',
        description:
          'Asking for conceptual explanations is encouraged; asking others to do graded work for you is not.',
      },
      {
        title: 'Be supportive',
        description:
          'Finals week is stressful enough—keep advice helpful and kind.',
      },
    ],
    posts: [
      {
        post_id: 401,
        author: 'sem5_survivor',
        community: 'uni',
        date_of_publish: hoursAgo(5),
        title: 'How do you balance 3 term projects and midterm prep in the same week?',
        score: 540,
        comment_count: 96,
        image: null,
      },
      {
        post_id: 402,
        author: 'coffee_and_notes',
        community: 'uni',
        date_of_publish: daysAgo(2),
        title: 'Spaced repetition actually saved my operating systems grade this semester',
        score: 812,
        comment_count: 64,
        image: makeThumbSvg('#3a1c71', '#d76d77', 'Study Tips'),
      },
    ],
  },
  gaming: {
    name: 'gaming',
    banner: makeBannerSvg('#141e30', '#ff4500', 't/gaming'),
    pfp: null,
    created_at: '2007-09-17',
    visibility: 'Public',
    weekly_visitors: 2650000,
    weekly_contributions: 84300,
    description:
      'The hub for PC, console, and indie gaming discussions, reviews, screenshots, and release news.',
    rules: [
      {
        title: 'Tag spoilers clearly',
        description:
          'Never put major story spoilers in post titles for recently released games.',
      },
      {
        title: 'Include the game title in your post',
        description:
          'Let everyone know which game is featured in your screenshot or clip.',
      },
      {
        title: 'No piracy links or cheating tools',
        description:
          'Keep discussions fair and within platform guidelines.',
      },
    ],
    posts: [
      {
        post_id: 501,
        author: 'indie_scout',
        community: 'gaming',
        date_of_publish: hoursAgo(1),
        title: 'What is an indie game from the last two years that completely blew you away?',
        score: 2150,
        comment_count: 482,
        image: makeThumbSvg('#141e30', '#ff4500', 'Indie Gems'),
      },
      {
        post_id: 502,
        author: 'frame_counter',
        community: 'gaming',
        date_of_publish: hoursAgo(11),
        title: 'Why 60 FPS with consistent frame pacing feels better than an unstable 120 FPS',
        score: 1490,
        comment_count: 230,
        image: null,
      },
    ],
  },
}

export function getCommunityData(rawName) {
  const normalized = (rawName || 'programming').trim()
  const existing = COMMUNITIES_DATA[normalized.toLowerCase()]
  if (existing) {
    return existing
  }

  return {
    name: normalized,
    banner: makeBannerSvg('#2c3e50', '#ff4500', 't/' + normalized),
    pfp: null,
    created_at: '2024-01-15',
    visibility: 'Public',
    weekly_visitors: 12400,
    weekly_contributions: 860,
    description: `Welcome to t/${normalized}! A thread-it community for sharing posts, questions, and discussions around ${normalized}.`,
    rules: [
      {
        title: 'Stay on topic',
        description: `All posts and comments should relate to ${normalized}.`,
      },
      {
        title: 'Be respectful',
        description: 'Treat fellow community members with courtesy and avoid personal attacks.',
      },
      {
        title: 'No spam or self-promotion',
        description: 'Avoid repetitive promotional links or off-topic advertisements.',
      },
    ],
    posts: [
      {
        post_id: 901,
        author: 'thread_mod',
        community: normalized,
        date_of_publish: hoursAgo(6),
        title: `Welcome to t/${normalized}! Introduce yourself and share what brought you here`,
        score: 128,
        comment_count: 24,
        image: null,
      },
    ],
  }
}
