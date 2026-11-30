'use client';

import { useRef, useState, type KeyboardEvent } from 'react';
import Demo from './Demo';
import Link from 'next/link';
import { BrandMark, Icon, type IconName } from './Icons';
import Photo from './Photo';
import { asset } from './asset';
import { kampala2026, kampalaPhotos } from './events';
import {
  COMMUNITY_DAYS_VIDEO,
  DOCS,
  FORUM,
  GITHUB,
  GITHUB_PORTAL,
  NEWSLETTER_FORM,
  docs,
} from './site';

const workflows: {
  label: string;
  name: string;
  eyebrow: string;
  title: string;
  description: string;
  icon: IconName;
  features: string[];
  link: string;
}[] = [
  {
    label: 'Collect',
    name: 'Formulus',
    eyebrow: 'YOUR FIELD COMPANION',
    title: 'Out there is where it starts.',
    description:
      'Bring custom forms and apps to the field, capture photos and locations, and keep collecting after the signal drops.',
    icon: 'phone',
    features: [
      'Offline-first: By design',
      'Forms that fit your work',
      'Photos, audio & locations',
    ],
    link: docs.formulus,
  },
  {
    label: 'Synchronize',
    name: 'Synkronus',
    eyebrow: 'THE CONNECTION BETWEEN',
    title: 'Get everyone on the same page.',
    description:
      'When a connection comes back, Synkronus pulls observations together through one public API, from phones, desktops, and the web.',
    icon: 'sync',
    features: [
      'One API, many clients',
      'Observation & attachment sync',
      'Self-host on your terms',
    ],
    link: docs.synkronus,
  },
  {
    label: 'Explore',
    name: 'ODE Desktop',
    eyebrow: 'FROM OBSERVATION TO UNDERSTANDING',
    title: 'Make something of what you find.',
    description:
      'Manage observations on your desktop, build a custom app in the workbench, or export with the CLI for your own analysis tools.',
    icon: 'desktop',
    features: [
      'Local data management',
      'Forms & app workbench',
      'CLI exports for analysis',
    ],
    link: docs.odeDesktop,
  },
];

const features = [
  {
    title: 'Great for longitudinal field studies',
    description:
      'ODE is a platform for building sophisticated data collection instruments.',
  },
  {
    title: 'Focus on what matters',
    description:
      'Spend your time designing your data collection instruments instead of building the infrastructure for it.',
  },
  {
    title: 'Cross platform & open source',
    description:
      'ODE is available for Android and iOS. It is 100% FLOSS (Free/Libre Open Source Software) and focused on providing a great developer experience.',
  },
];

function HeroVisual() {
  return (
    <div className="hero-visual">
      <figure className="hero-phone">
        <img
          src={asset('/screens/formulus-observations.jpg')}
          alt="The Formulus app on a phone, showing a list of synced field observations"
          width={520}
          height={1069}
        />
      </figure>
    </div>
  );
}

function WorkflowPreview({ active }: { active: number }) {
  if (active === 0)
    return (
      <div className="workflow-preview collect-preview">
        <div className="preview-window-top">
          <span>
            <i />
            <i />
            <i />
          </span>
          <span>FORMULUS / FIELD KIT</span>
          <Icon name="offline" size="var(--icon-size-sm)" />
        </div>
        <div className="mini-form">
          <span className="small-eyebrow">ENVIRONMENTAL MONITORING</span>
          <h4>
            A closer look at
            <br />
            the world around us.
          </h4>
          <div className="mini-form-row">
            <span>
              <Icon name="pin" size="var(--icon-size-site-15)" /> Location
              captured
            </span>
            <Icon name="check" size="var(--icon-size-site-14)" />
          </div>
          <div className="mini-form-row">
            <span>
              <Icon name="leaf" size="var(--icon-size-site-15)" /> Woodland
              habitat
            </span>
            <Icon name="check" size="var(--icon-size-site-14)" />
          </div>
          <div className="mini-save">
            Observation saved <Icon name="check" size="var(--icon-size-sm)" />
          </div>
          <span className="preview-caption">
            Sample interface · works without a network
          </span>
        </div>
      </div>
    );
  if (active === 1)
    return (
      <div className="workflow-preview sync-preview">
        <div className="preview-window-top">
          <span>
            <i />
            <i />
            <i />
          </span>
          <span>SYNKRONUS / CONNECTED</span>
          <Icon name="sync" size="var(--icon-size-sm)" />
        </div>
        <div className="sync-diagram">
          <div className="device-nodes">
            <span>
              <Icon name="phone" size="var(--icon-size-site-25)" />
            </span>
            <span>
              <Icon name="desktop" size="var(--icon-size-site-25)" />
            </span>
            <span>
              <Icon name="code" size="var(--icon-size-site-25)" />
            </span>
          </div>
          <div className="connection-lines" />
          <div className="server-node">
            <BrandMark />
            <strong>Synkronus</strong>
            <span>One shared API</span>
          </div>
          <span className="preview-caption">
            Your devices. Your server. In sync.
          </span>
        </div>
      </div>
    );
  return (
    <div className="workflow-preview explore-preview">
      <div className="preview-window-top">
        <span>
          <i />
          <i />
          <i />
        </span>
        <span>ODE DESKTOP / OBSERVATIONS</span>
        <Icon name="desktop" size="var(--icon-size-sm)" />
      </div>
      <div className="mini-table">
        <div className="mini-table-heading">
          <span>Field observations</span>
          <span>Sample dataset</span>
        </div>
        <div className="table-row table-head">
          <span>OBSERVATION</span>
          <span>HABITAT</span>
          <span>STATUS</span>
        </div>
        {['Woodland', 'Wetland', 'Grassland', 'Woodland'].map(
          (habitat, index) => (
            <div className="table-row" key={index}>
              <span>OBS–00{index + 1}</span>
              <span>{habitat}</span>
              <span className="table-status">
                <Icon name="check" size="var(--icon-size-xs)" /> Synced
              </span>
            </div>
          ),
        )}
        <div className="mini-export">
          <Icon name="layers" size="var(--icon-size-site-17)" />
          <span>Export when you need it.</span>
          <Icon name="diagonal" size="var(--icon-size-site-15)" />
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const [demoOpen, setDemoOpen] = useState(false);
  const [activeWorkflow, setActiveWorkflow] = useState(0);
  const tabsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const workflow = workflows[activeWorkflow];

  function onTabKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    let next = index;
    if (event.key === 'ArrowRight') next = (index + 1) % workflows.length;
    else if (event.key === 'ArrowLeft')
      next = (index + workflows.length - 1) % workflows.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = workflows.length - 1;
    else return;
    event.preventDefault();
    setActiveWorkflow(next);
    tabsRef.current[next]?.focus();
  }

  return (
    <>
      <aside className="home-announcement" aria-label="Latest news">
        <div className="container home-announcement-inner">
          <span className="home-announcement-badge">Community Days</span>
          <span>
            {kampala2026.name}, {kampala2026.edition}: see what we built
            together.
          </span>
          <span className="home-announcement-links">
            <Link href={kampala2026.href}>
              Read the recap <Icon name="arrow" size="var(--icon-size-sm)" />
            </Link>
            <a href={COMMUNITY_DAYS_VIDEO} target="_blank" rel="noreferrer">
              Watch the video{' '}
              <Icon name="diagonal" size="var(--icon-size-xs)" />
            </a>
          </span>
        </div>
      </aside>

      <section className="hero container" aria-labelledby="hero-title">
        <div className="hero-copy">
          <h1 id="hero-title" className="hero-title-statement">
            A symphony of data instruments to support your data collection and
            analysis.
          </h1>
          <p className="hero-description">
            Formulus stores observations on the phone.
            <br className="desktop-break" /> Synkronus brings them together when
            a connection returns.
          </p>
          <div className="hero-actions">
            <a
              className="button button-lime"
              href={DOCS}
              target="_blank"
              rel="noreferrer"
            >
              Check out the documentation{' '}
              <Icon name="diagonal" size="var(--icon-size-site-19)" />
            </a>
            <button className="text-button" onClick={() => setDemoOpen(true)}>
              <span className="play-icon">
                <Icon name="play" size="var(--icon-size-xs)" />
              </span>{' '}
              See how it works
            </button>
          </div>
          <div className="hero-footnote">
            <span>
              <Icon name="check" size="var(--icon-size-site-13)" />{' '}
              Offline-first
            </span>
            <span>
              <Icon name="check" size="var(--icon-size-site-13)" /> Android
              &amp; iOS
            </span>
            <span>
              <Icon name="check" size="var(--icon-size-site-13)" /> Open source
            </span>
          </div>
        </div>
        <HeroVisual />
      </section>

      <section
        className="purpose-strip"
        aria-label="Made for many kinds of fieldwork"
      >
        <div className="container purpose-inner">
          <p>
            Built for <br />
            <strong>field work.</strong>
          </p>
          <span>
            <Icon name="leaf" size="var(--icon-size-site-22)" /> Conservation
          </span>
          <span>
            <Icon name="heart" size="var(--icon-size-site-22)" /> Public health
          </span>
          <span>
            <Icon name="people" size="var(--icon-size-site-22)" /> Communities
          </span>
          <span>
            <Icon name="flask" size="var(--icon-size-site-22)" /> Research
          </span>
          <span className="purpose-more">
            And other field work{' '}
            <Icon name="diagonal" size="var(--icon-size-sm)" />
          </span>
        </div>
      </section>
      <section
        className="container section-space home-intro"
        aria-labelledby="intro-title"
      >
        <span className="eyebrow">ABOUT ODE</span>
        <h2 id="intro-title">The Open Data Ensemble</h2>
        <p className="home-pronounce">
          ODE is pronounced like “code”, without the “C.”
        </p>
        <p className="home-lead">
          The Open Data Ensemble (ODE) is a comprehensive platform for building
          sophisticated data collection instruments. It provides a collection of
          open source technologies and resources that help you build and deploy
          digital tools for mobile data collection. Together, we envision a
          world where data collection is seamless, efficient, and accessible to
          everyone, enabling better decision-making through high-quality data.
        </p>
      </section>

      <section
        className="container home-features"
        aria-label="Why teams use ODE"
      >
        {features.map((feature) => (
          <article className="home-feature" key={feature.title}>
            <h3>{feature.title}</h3>
            <p>{feature.description}</p>
          </article>
        ))}
      </section>

      <section
        className="platform-section section-space container"
        id="platform"
        aria-labelledby="platform-title"
      >
        <div className="section-heading">
          <div>
            <span className="eyebrow">THE PLATFORM</span>
            <h2 id="platform-title">ODE Platform Demo</h2>
          </div>
          <div className="home-platform-intro">
            <p>
              ODE is flexible by design, and applications built using the ODE
              framework support an exceptional range of features and data
              collection scenarios. Explore our platform to see sample
              configurations, data collection workflows, and more!
            </p>
            <a
              className="inline-link"
              href={docs.quickStart}
              target="_blank"
              rel="noreferrer"
            >
              Explore Documentation{' '}
              <Icon name="diagonal" size="var(--icon-size-site-17)" />
            </a>
          </div>
        </div>
        <div
          className="workflow-tabs"
          role="tablist"
          aria-label="Explore the ODE workflow"
        >
          {workflows.map((item, index) => (
            <button
              key={item.label}
              ref={(element) => {
                tabsRef.current[index] = element;
              }}
              id={`workflow-tab-${index}`}
              role="tab"
              aria-selected={activeWorkflow === index}
              aria-controls={`workflow-panel-${index}`}
              tabIndex={activeWorkflow === index ? 0 : -1}
              className={activeWorkflow === index ? 'active' : ''}
              onClick={() => setActiveWorkflow(index)}
              onKeyDown={(event) => onTabKeyDown(event, index)}
            >
              <span className="tab-number">0{index + 1}</span>
              <Icon name={item.icon} size="var(--icon-size-md)" />
              <span>{item.label}</span>
              <Icon name="arrow" size="var(--icon-size-site-19)" />
            </button>
          ))}
        </div>
        <div
          className={`workflow-panel workflow-panel-${activeWorkflow}`}
          role="tabpanel"
          id={`workflow-panel-${activeWorkflow}`}
          aria-labelledby={`workflow-tab-${activeWorkflow}`}
          tabIndex={0}
        >
          <div className="workflow-copy" key={workflow.name}>
            <span className="product-name">
              <span className="product-icon">
                <Icon name={workflow.icon} size="var(--icon-size-site-22)" />
              </span>
              {workflow.name}
            </span>
            <span className="small-eyebrow">{workflow.eyebrow}</span>
            <h3>{workflow.title}</h3>
            <p>{workflow.description}</p>
            <ul>
              {workflow.features.map((feature) => (
                <li key={feature}>
                  <Icon name="check" size="var(--icon-size-site-15)" />
                  {feature}
                </li>
              ))}
            </ul>
            <a
              className="inline-link"
              href={workflow.link}
              target="_blank"
              rel="noreferrer"
            >
              Explore {workflow.name}{' '}
              <Icon name="diagonal" size="var(--icon-size-site-17)" />
            </a>
          </div>
          <div className="workflow-art">
            <WorkflowPreview active={activeWorkflow} />
          </div>
        </div>
        <div className="platform-note">
          <Icon name="code" size="var(--icon-size-site-17)" />
          <p>
            Also part of the ensemble.{' '}
            <a href={GITHUB_PORTAL} target="_blank" rel="noreferrer">
              Web Portal <Icon name="diagonal" size="var(--icon-size-xs)" />
            </a>
            <span>·</span>
            <a href={docs.synkronusCli} target="_blank" rel="noreferrer">
              Command-line tools{' '}
              <Icon name="diagonal" size="var(--icon-size-xs)" />
            </a>
            <span>·</span>
            <a href={docs.architecture} target="_blank" rel="noreferrer">
              One shared API <Icon name="diagonal" size="var(--icon-size-xs)" />
            </a>
          </p>
        </div>
      </section>

      <section
        className="container section-space home-split"
        aria-labelledby="community-title"
      >
        <figure className="home-split-media">
          <Photo
            photo={kampalaPhotos.table}
            sizes="(max-width: 900px) 92vw, 46vw"
            className="home-split-photo"
          />
          <figcaption>
            {kampala2026.name}, {kampala2026.edition}.{' '}
            <Link href={kampala2026.href}>See how the day went</Link>
          </figcaption>
        </figure>
        <div className="home-split-copy">
          <span className="eyebrow">COMMUNITY</span>
          <h2 id="community-title">ODE Community</h2>
          <p>
            The ODE Community is a space for developers, data scientists,
            researchers, and innovators to share knowledge, provide technical
            assistance to other users, and explore new opportunities for
            learning and collaboration.
          </p>
          <p>
            It features product updates and roadmaps, discussions about the
            resources included in ODE, and more. We invite you to join us and
            introduce yourself!
          </p>
          <div className="home-actions">
            <a
              className="button button-dark"
              href={FORUM}
              target="_blank"
              rel="noreferrer"
            >
              Join the Community{' '}
              <Icon name="diagonal" size="var(--icon-size-site-19)" />
            </a>
            <a
              className="button button-outline"
              href={GITHUB}
              target="_blank"
              rel="noreferrer"
            >
              View on GitHub{' '}
              <Icon name="diagonal" size="var(--icon-size-site-19)" />
            </a>
          </div>
        </div>
      </section>

      <section
        className="container section-space home-intro"
        aria-labelledby="open-source-title"
      >
        <span className="eyebrow">OPEN SOURCE</span>
        <h2 id="open-source-title">Creating Open Source Technology Together</h2>
        <p className="home-lead">
          Developers and designers in our open source community work together to
          build and expand the technical components that power applications
          built with the Open Data Ensemble, explore new integrations, and
          create reference applications that serve as templates for the creation
          of new data collection tools.
        </p>
        <p className="home-lead">
          Want to join us or build a new integration? Check out our{' '}
          <a href={GITHUB} target="_blank" rel="noreferrer">
            GitHub
          </a>{' '}
          or join us on the{' '}
          <a href={FORUM} target="_blank" rel="noreferrer">
            Community Forum
          </a>
          !
        </p>
        <a
          className="button button-outline"
          href={DOCS}
          target="_blank"
          rel="noreferrer"
        >
          Technical Overview{' '}
          <Icon name="diagonal" size="var(--icon-size-site-19)" />
        </a>
      </section>

      <section
        className="container section-space home-involved"
        id="get-started"
        aria-labelledby="involved-title"
      >
        <span className="eyebrow">GET INVOLVED</span>
        <h2 id="involved-title">Get Involved</h2>
        <div className="home-involved-grid">
          <article className="home-involved-card">
            <h3>Are you a developer?</h3>
            <ul>
              <li>
                Help us improve the ODE{' '}
                <a href={DOCS} target="_blank" rel="noreferrer">
                  documentation
                </a>
              </li>
              <li>
                <a href={GITHUB} target="_blank" rel="noreferrer">
                  Share a new idea or question
                </a>{' '}
                on GitHub
              </li>
              <li>Contribute to open source components</li>
            </ul>
          </article>
          <article className="home-involved-card">
            <h3>Are you a researcher or data practitioner?</h3>
            <ul>
              <li>
                <a href={FORUM} target="_blank" rel="noreferrer">
                  Share your expertise
                </a>{' '}
                on the Forum
              </li>
              <li>
                <a href="#newsletter">Sign up for the ODE newsletter</a> to get
                the latest updates
              </li>
              <li>Provide feedback on features and workflows</li>
            </ul>
          </article>
        </div>
      </section>

      <section
        className="cta-section"
        id="newsletter"
        aria-labelledby="newsletter-title"
      >
        <div className="container cta-inner">
          <span className="eyebrow">
            <span className="status-dot" /> NEWSLETTER
          </span>
          <h2 id="newsletter-title">Stay updated on ODE</h2>
          <p>Get updates on new releases, features, and community events.</p>
          <form
            className="newsletter-form"
            action={NEWSLETTER_FORM}
            method="post"
          >
            <input
              type="email"
              name="email_address"
              placeholder="Email address"
              aria-label="Email address"
              autoComplete="email"
              required
            />
            <button className="button button-dark" type="submit">
              Subscribe
            </button>
          </form>
          <p className="newsletter-note">
            We respect your privacy. Unsubscribe at any time.
          </p>
        </div>
      </section>
      {demoOpen && <Demo onClose={() => setDemoOpen(false)} />}
    </>
  );
}
