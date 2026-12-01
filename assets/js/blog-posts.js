/* Use a unique slug for each post. Body HTML is authored here. */
export const POSTS = [
  {
    slug: "gamebot-cong-dong-game",
    category: "game",
    label: "GAMES & COMMUNITY",
    cover: "game",
    title: "GameBot: Where does a gaming community begin?",
    excerpt: "Before features and interfaces, there’s a smaller question. What makes players want to come back?",
    body: `
      <h2>Start with the players</h2>
      <p>GameBot is my idea for a gaming community website. Before adding features, I want to be clear about who the site is for and what it helps them do.</p>
      <p>Someone might be looking for people to play with. Someone else might need help fixing a bug, want to share a mod, or just have a story about a world they built. These needs overlap, but they call for different ways of organizing the site.</p>
      <h2>Keep the first visit simple</h2>
      <p>The first version can focus on one path: find a topic, read a useful discussion, and join in.</p>
      <ul>
        <li>Clear topics so newcomers know where to start.</li>
        <li>Posts that are easy to read, with replies that are easy to follow.</li>
        <li>A way to report disruptive content and clear rules for taking part.</li>
      </ul>
      <blockquote>A community needs a reason to come back as much as it needs a reason to sign up.</blockquote>
      <h2>What to try first</h2>
      <p>I want to test that path with a small group before expanding the site. Seeing where players get stuck will help me choose the next feature.</p>
      <p>This is an outline for GameBot, which is still a work in progress.</p>
    `,
  },
  {
    slug: "react-ecommerce-tu-giao-dien-den-he-thong",
    category: "code",
    label: "PROGRAMMING",
    cover: "code",
    title: "From an interface to an entire store",
    excerpt: "Notes on building an ecommerce project in React, from the storefront to the admin area and access controls.",
    body: `
      <h2>The interface is the starting point</h2>
      <p>My ecommerce project has a storefront and an admin area. Shoppers see products, a cart, and checkout. The people running the shop also need to manage products, orders, users, and content.</p>
      <p>This draft looks at how to divide responsibilities across those parts of the system.</p>
      <h2>Organize routes by what users need</h2>
      <p>Public pages should be easy to reach. Account pages need to know who is signed in. The admin area needs to check both identity and permission for each action.</p>
      <p>In React, <code>RequireAuth</code> and <code>RequireAdmin</code> can guide navigation and hide controls a user cannot use. The API still needs to authenticate users and check permissions on the server.</p>
      <h2>Finish one flow first</h2>
      <p>A useful first milestone is a complete order: view a product, add it to a cart, place the order, and find it in the admin area.</p>
      <ul>
        <li>How does the system handle missing or invalid input?</li>
        <li>What does the user see when the network fails?</li>
        <li>Can someone accidentally place two orders by submitting twice?</li>
      </ul>
      <blockquote>A flow that works end to end usually teaches me more than a set of polished screens in isolation.</blockquote>
      <h2>What comes next</h2>
      <p>Fine-grained permissions, payments, reviews, and admin tools should follow the needs of the shop. These are plans for the project, and the features are still in development.</p>
    `,
  },
  {
    slug: "y-tuong-chua-thanh-hinh",
    category: "notes",
    label: "NOTES",
    cover: "notes",
    title: "Leave room for ideas that are still taking shape",
    excerpt: "Some ideas need time before they turn into projects. A clear note can be a good first step.",
    body: `
      <h2>A question can be worth keeping</h2>
      <p>Learning to build AI, starting a gaming community, and building a store all raise more questions than I can answer at once. This blog gives me somewhere to keep those questions while I work them out.</p>
      <p>One way to start writing is to take a question, explain what I tried, and say where I’m still unsure.</p>
      <h2>Record what you don’t understand yet</h2>
      <p>A note can be small. What went wrong today? What did I check? Why does the fix seem to work?</p>
      <ul>
        <li>What was the original question?</li>
        <li>What have I verified?</li>
        <li>Which parts are still guesses?</li>
        <li>What should I try next time?</li>
      </ul>
      <h2>Keep a trail of what you learn</h2>
      <p>Short notes make it easier to see how my thinking changes. Some may grow into guides. Others only need to mark a point along the way.</p>
      <blockquote>A question can be worth saving while the answer is still taking shape.</blockquote>
    `,
  },
];
