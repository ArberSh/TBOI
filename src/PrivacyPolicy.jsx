import { Room, SiteFooter, SiteHeader } from './Room';

export default function PrivacyPolicy() {
  return (
    <div className="page">
      <SiteHeader />
      <Room quiet>
        <article className="prose">
        <h1 className="title">Privacy Policy</h1>
        <p>Last updated: December 2026</p>

        <section>
          <h2>Overview</h2>
          <p>Isaac Arcade ("we", "the site") is a free-to-play collection of daily mini-games based on The Binding of Isaac. We take your privacy seriously. This page explains what data is collected when you visit, and how it is used.</p>
        </section>

        <section>
          <h2>Google AdSense &amp; Advertising</h2>
          <p>This site uses <strong>Google AdSense</strong> to display advertisements. Google AdSense may use cookies and web beacons to serve ads based on your prior visits to this site and other sites on the internet.</p>
          <p>Google's use of advertising cookies enables it and its partners to serve ads to you based on your visit to our site and/or other sites on the internet. You may opt out of personalized advertising by visiting <a href="https://www.google.com/settings/ads" target="_blank" rel="noopener noreferrer">Google Ads Settings</a>.</p>
        </section>

        <section>
          <h2>Cookies</h2>
          <p>We use the following types of cookies:</p>
          <ul>
            <li><strong>Game state cookies / localStorage</strong> — store your daily game progress locally in your browser. We do not ask for your name, email or an account.</li>
            <li><strong>Google Analytics cookies</strong> — help us understand how visitors use the site (page views, session duration). This data is aggregated and anonymous.</li>
            <li><strong>Google AdSense cookies</strong> — used by Google to deliver and personalize advertisements. These cookies may track browsing activity across sites to serve relevant ads.</li>
          </ul>
          <p>You can control or disable cookies through your browser settings. Disabling cookies may affect some site functionality and the relevance of ads shown.</p>
        </section>

        <section>
          <h2>Guess the Item results</h2>
          <p>When you play today's Guess the Item puzzle, the site saves one record when you start and one when you finish, in our database hosted by Supabase. They hold the item name, the date, whether the game was started, won or lost, and the number of attempts. We use it to show what share of players solved the puzzle.</p>
          <p>We do not add your name, email or an advertising ID to these records. Your browser remembers that you started, so the same game is not counted twice. As with any website, our hosting and database providers receive your IP address when your browser connects to them.</p>
          <p>Boss Finder, Color Match and puzzles from the archive do not send results to this database.</p>
        </section>

        <section>
          <h2>Your Choices</h2>
          <p>You can opt out of personalized advertising from Google and other participating ad networks through the following links:</p>
          <ul>
            <li><a href="https://www.google.com/settings/ads" target="_blank" rel="noopener noreferrer">Google Ads Settings</a></li>
            <li><a href="https://optout.networkadvertising.org/" target="_blank" rel="noopener noreferrer">NAI Consumer Opt-Out</a></li>
            <li><a href="https://optout.aboutads.info/" target="_blank" rel="noopener noreferrer">DAA Opt-Out</a></li>
          </ul>
        </section>

        <section>
          <h2>Third-Party Privacy Policies</h2>
          <p>Isaac Arcade does not control the cookies or data practices of third-party ad servers. For more information, see <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Google's Privacy Policy</a>.</p>
        </section>

        <section>
          <h2>Children's Privacy</h2>
          <p>This site is not directed at children under the age of 13 and we do not knowingly collect personal information from children.</p>
        </section>

        <section>
          <h2>Contact</h2>
          <p>If you have questions about this Privacy Policy, you can reach us at <a href="mailto:arbershaska2@gmail.com">arbershaska2@gmail.com</a>.</p>
        </section>
        </article>
      </Room>
      <SiteFooter />
    </div>
  );
}
