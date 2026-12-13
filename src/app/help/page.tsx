import Link from "next/link";
import {
  LuCoffee,
  LuFiles,
  LuHeart,
  LuKeyboard,
  LuMail,
  LuMap,
  LuSlidersHorizontal,
  LuUsers,
} from "react-icons/lu";
import { FaGithub, FaYoutube, FaDiscord } from "react-icons/fa";
import { FaXTwitter } from "react-icons/fa6";
import CredibilityBadge from "@/components/ui/CredibilityBadge";
import PublicPageHeader from "@/components/ui/PublicPageHeader";
import styles from "./page.module.css";

const CREDIBILITY_LEGEND = [
  { tier: 1, label: "Verified", description: "(filled badge): a well-established outlet." },
  { tier: 2, label: "Credible", description: "(outline check): a generally reliable source." },
  { tier: 3, label: "Unverified", description: "(dashed circle): not yet rated, so check other reports." },
] as const;

const SOCIAL_LINKS = [
  { href: "https://x.com/seraphimosint", label: "Follow Seraphim on X", Icon: FaXTwitter },
  { href: "https://www.youtube.com/@seraphimosint", label: "Subscribe to Seraphim on YouTube", Icon: FaYoutube },
  { href: "https://discord.gg/rqaBsXkFmY", label: "Join the Seraphim Discord", Icon: FaDiscord },
] as const;

export default function HelpPage() {
  return (
    <div className={styles.pageWrapper}>
      <PublicPageHeader />
      <main className={styles.container}>
        <section className={styles.hero} aria-labelledby="help-title">
          <span className={styles.eyebrow}>Help &amp; info</span>
          <h1 id="help-title">Welcome to Seraphim</h1>
          <p>
            A real-time map of world news. We gather headlines from around the
            globe, work out where each story happens and plot it on an
            interactive map.
          </p>
        </section>

        <section className={styles.section} aria-labelledby="help-map">
          <h2 id="help-map" className={styles.sectionTitle}>
            <LuMap aria-hidden="true" />
            How to read the map
          </h2>

          <dl className={styles.legend}>
            <div className={styles.legendRow}>
              <dt className={styles.legendKey}>
                <span className={styles.clusterSwatches} aria-hidden="true">
                  <span className={styles.clusterSm}>60</span>
                  <span className={styles.clusterMd}>150</span>
                  <span className={styles.clusterLg}>600</span>
                </span>
                Clusters
              </dt>
              <dd>
                The number in a circle is how many stories are in that area.
                Bigger, deeper red circles hold more stories. Select a cluster
                to zoom in. &ldquo;Muted clusters&rdquo; in map settings shows
                them smaller and grey.
              </dd>
            </div>

            <div className={styles.legendRow}>
              <dt className={styles.legendKey}>Source credibility</dt>
              <dd>
                <ul className={styles.credibilityList}>
                  {CREDIBILITY_LEGEND.map(({ tier, label, description }) => (
                    <li key={tier}>
                      <CredibilityBadge tier={tier} size={18} />
                      <span>
                        <strong>{label}</strong> {description}
                      </span>
                    </li>
                  ))}
                </ul>
              </dd>
            </div>

            <div className={styles.legendRow}>
              <dt className={styles.legendKey}>
                <span className={styles.reportCount} aria-hidden="true">
                  <LuFiles /> 17
                </span>
                Report count
              </dt>
              <dd>
                How many reports cover the same story. More reports from
                different outlets means the story is better corroborated.
              </dd>
            </div>

            <div className={styles.legendRow}>
              <dt className={styles.legendKey}>
                <LuSlidersHorizontal aria-hidden="true" />
                Filters
              </dt>
              <dd>
                Narrow the map by category, time window, source, minimum
                number of reports and credibility. Some filters need a free
                account or a paid plan.
              </dd>
            </div>

            <div className={styles.legendRow}>
              <dt className={styles.legendKey}>
                <LuKeyboard aria-hidden="true" />
                Keyboard
              </dt>
              <dd>
                Press <kbd>Esc</kbd> to close an open map panel or dialog.
              </dd>
            </div>
          </dl>
        </section>

        <section className={styles.section} aria-labelledby="help-support">
          <h2 id="help-support" className={styles.sectionTitle}>
            <LuHeart aria-hidden="true" />
            Support Seraphim
          </h2>
          <p className={styles.text}>
            Seraphim is actively developed and maintained. If you find it
            useful, consider supporting its development.
          </p>
          <a
            href="https://ko-fi.com/dnasha"
            target="_blank"
            rel="noopener noreferrer"
            className={styles.kofiButton}
            title="Support Seraphim development on Ko-fi"
          >
            <LuCoffee aria-hidden="true" />
            Support on Ko-fi
          </a>
        </section>

        <section className={styles.section} aria-labelledby="help-source">
          <h2 id="help-source" className={styles.sectionTitle}>
            <FaGithub aria-hidden="true" />
            Open source
          </h2>
          <p className={styles.text}>
            Seraphim is open source and contributors are welcome. Browse the
            code, report issues or open a pull request on GitHub.
          </p>
          <a
            href="https://github.com/dnasha/Seraphim"
            target="_blank"
            rel="noopener noreferrer"
            className={styles.link}
            title="Open the Seraphim source repository on GitHub"
          >
            github.com/dnasha/Seraphim
          </a>
        </section>

        <section className={styles.section} aria-labelledby="help-contact">
          <h2 id="help-contact" className={styles.sectionTitle}>
            <LuMail aria-hidden="true" />
            Contact us
          </h2>
          <p className={styles.text}>Need help or have feedback? Email us:</p>
          <dl className={styles.contactList}>
            <div>
              <dt>Support</dt>
              <dd>
                <a href="mailto:support@seraphi.me" className={styles.link} title="Email Seraphim support">
                  support@seraphi.me
                </a>
              </dd>
            </div>
            <div>
              <dt>Feedback</dt>
              <dd>
                <a href="mailto:feedback@seraphi.me" className={styles.link} title="Email product feedback to Seraphim">
                  feedback@seraphi.me
                </a>
              </dd>
            </div>
            <div>
              <dt>Legal</dt>
              <dd>
                <a href="mailto:legal@seraphi.me" className={styles.link} title="Email the Seraphim legal contact">
                  legal@seraphi.me
                </a>
              </dd>
            </div>
          </dl>
        </section>

        <section className={styles.section} aria-labelledby="help-community">
          <h2 id="help-community" className={styles.sectionTitle}>
            <LuUsers aria-hidden="true" />
            Community &amp; socials
          </h2>
          <p className={styles.text}>
            Join the community or follow along for updates.
          </p>
          <ul className={styles.socialGrid}>
            {SOCIAL_LINKS.map(({ href, label, Icon }) => (
              <li key={href}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.socialBtn}
                  aria-label={label}
                  title={label}
                >
                  <Icon aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </section>

        <div className={styles.explorePrompt}>
          <p>Ready to look around?</p>
          <Link href="/" title="Explore the live map">Explore the live map <span aria-hidden="true">→</span></Link>
        </div>

        <footer className={styles.footer}>
          <span>&copy; {new Date().getFullYear()} Seraphim · A clearer view of the world.</span>
          <nav aria-label="Help page links">
            <Link href="/help" aria-current="page" title="Get help">Help</Link>
            <Link href="/pricing" title="Compare Seraphim plans">Pricing</Link>
            <Link href="/terms?from=help" title="Read the Terms of Service">Terms</Link>
            <Link href="/privacy?from=help" title="Read the Privacy Policy">Privacy</Link>
          </nav>
        </footer>
      </main>
    </div>
  );
}
