import Link from "next/link";
import {
  LuCoffee,
  LuFiles,
  LuKeyboard,
  LuMail,
  LuMap,
  LuSlidersHorizontal,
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

const CONTACT_EMAILS = [
  { label: "Support", email: "support@seraphi.me", title: "Email Seraphim support" },
  { label: "Feedback", email: "feedback@seraphi.me", title: "Email product feedback to Seraphim" },
  { label: "Legal", email: "legal@seraphi.me", title: "Email the Seraphim legal contact" },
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
        <h1 className="visually-hidden">Help</h1>

        <section className={styles.section} aria-labelledby="help-map">
          <div className={styles.sectionHeading}>
            <LuMap size={18} aria-hidden="true" />
            <h2 id="help-map" className={styles.sectionTitle}>How to read the map</h2>
          </div>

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
                The number is how many stories are in that area; bigger, deeper
                red circles hold more. Select a cluster to zoom in.
                &ldquo;Muted clusters&rdquo; in map settings shows them smaller
                and grey.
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
                Reports covering the same story. More reports from different
                outlets means better corroboration.
              </dd>
            </div>

            <div className={styles.legendRow}>
              <dt className={styles.legendKey}>
                <LuSlidersHorizontal aria-hidden="true" />
                Filters
              </dt>
              <dd>
                Narrow by category, time window, source, minimum reports and
                credibility. Some filters need a free account or a paid plan.
              </dd>
            </div>

            <div className={styles.legendRow}>
              <dt className={styles.legendKey}>
                <LuKeyboard aria-hidden="true" />
                Keyboard
              </dt>
              <dd>
                <kbd>Esc</kbd> closes an open map panel or dialog.
              </dd>
            </div>
          </dl>
        </section>

        <section className={styles.section} aria-labelledby="help-contact">
          <div className={styles.sectionHeading}>
            <LuMail size={18} aria-hidden="true" />
            <h2 id="help-contact" className={styles.sectionTitle}>Contact</h2>
          </div>

          <dl className={styles.contactList}>
            {CONTACT_EMAILS.map(({ label, email, title }) => (
              <div key={email}>
                <dt>{label}</dt>
                <dd>
                  <a href={`mailto:${email}`} className={styles.link} title={title}>
                    {email}
                  </a>
                </dd>
              </div>
            ))}
          </dl>

          <ul className={styles.linkRow} aria-label="Support and community links">
            <li>
              <a
                href="https://ko-fi.com/dnasha"
                target="_blank"
                rel="noopener noreferrer"
                className={`${styles.linkBtn} ${styles.kofiBtn}`}
                title="Support Seraphim development on Ko-fi"
              >
                <LuCoffee aria-hidden="true" />
                Support on Ko-fi
              </a>
            </li>
            <li>
              <a
                href="https://github.com/dnasha/Seraphim"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.linkBtn}
                title="Open the Seraphim source repository on GitHub"
              >
                <FaGithub aria-hidden="true" />
                Source on GitHub
              </a>
            </li>
            {SOCIAL_LINKS.map(({ href, label, Icon }) => (
              <li key={href}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${styles.linkBtn} ${styles.iconBtn}`}
                  aria-label={label}
                  title={label}
                >
                  <Icon aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </section>

        <footer className={styles.footer}>
          <span>&copy; {new Date().getFullYear()} Seraphim</span>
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
