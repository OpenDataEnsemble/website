import type { Metadata } from 'next';
import { createSocialMetadata } from '../../../src/socialMetadata';
import { DOWNLOADS, GITHUB, GITHUB_ISSUES } from '../../../src/site';
import { testingRound } from './round';
import styles from './testing.module.css';

const title = 'Community testing';
const description =
  'Find the current ODE test builds, tasks and feedback instructions.';

export const metadata: Metadata = {
  title,
  description,
  ...createSocialMetadata(title, description),
};

const testingRecord = `${GITHUB_ISSUES}/1147`;
const testFlightGuide = `${GITHUB}/blob/dev/docs/docs/community/testflight-testing.md`;

export default function TestingPage() {
  const invitations =
    testingRound.status === 'open' ? testingRound.invitations : {};
  const channels = [
    { name: 'Formulus on iPhone', href: invitations.iphone },
    { name: 'ODE Desktop on Mac', href: invitations.mac },
    { name: 'Formulus on Android', href: invitations.android },
  ].filter(({ href }) => href);

  return (
    <article className={`container section-space ${styles.content}`}>
      <h1 className="page-title">{title}</h1>
      <p>
        <a href={DOWNLOADS}>Download stable releases</a>
      </p>

      <section aria-labelledby="round-heading">
        <h2 id="round-heading">Join a testing round</h2>
        {channels.length ? (
          <ul>
            {channels.map(({ name, href }) => (
              <li key={name}>
                <a href={href}>Join testing for {name}</a>
              </li>
            ))}
          </ul>
        ) : (
          <p>No testing round is open for public sign-ups.</p>
        )}
        <p>
          Check the <a href={testingRecord}>current testing record</a> for the
          dates, exact builds and shared tasks. If your invitation is missing or
          has expired, ask in the testing record before installing anything.
        </p>
        <p>
          <a href={testFlightGuide}>TestFlight guide for iPhone and Mac</a>
        </p>
      </section>

      <section aria-labelledby="before-heading">
        <h2 id="before-heading">Before installing a test build</h2>
        <p>
          A test build that uses the same app identity can replace your stable
          installation and access its local data. Use a spare device or a
          disposable test environment with a sample project and fictional data.
        </p>
        <p>
          After installing, check the version and build number against the
          testing record before starting the tasks.
        </p>
      </section>

      <section aria-labelledby="feedback-heading">
        <h2 id="feedback-heading">Send feedback</h2>
        <p>
          Follow the{' '}
          <a href={`${GITHUB_ISSUES}/1156`}>shared beta feedback process</a>. If
          a feedback form is unavailable, report through the testing record or
          the private channel agreed with the maintainers. Include your build
          number, device and steps to reproduce. Keep project data, server
          addresses and credentials out of public reports.
        </p>
      </section>
    </article>
  );
}
