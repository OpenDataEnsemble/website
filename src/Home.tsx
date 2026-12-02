'use client';

import { useRef, useState, type KeyboardEvent } from 'react';
import FieldGlobe from './FieldGlobe';
import EventTeaser from './EventTeaser';
import Testimonials from './Testimonials';
import { BrandMark, Icon, type IconName } from './Icons';
import LinkList from './LinkList';
import { asset } from './asset';
import {
  DOWNLOADS,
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

const moreLinks = [
  {
    label: 'FIELD STUDIES',
    title: 'Great for longitudinal field studies',
    description:
      'ODE is a platform for building sophisticated data collection instruments.',
    href: docs.whatIsOde,
    cta: 'What is ODE',
  },
  {
    label: 'YOUR FOCUS',
    title: 'Focus on what matters',
    description:
      'Spend your time designing your data collection instruments instead of building the infrastructure for it.',
    href: docs.gettingStarted,
    cta: 'Get started',
  },
  {
    label: 'OPEN SOURCE',
    title: 'Cross platform & open source',
    description:
      'ODE is available for Android and iOS. It is 100% free and open source software, focused on a great developer experience.',
    href: GITHUB,
    cta: 'View on GitHub',
  },
];

const involvedLinks = [
  {
    label: 'DEVELOPERS',
    title: 'Are you a developer?',
    description:
      'Help us improve the ODE documentation, share a new idea or question on GitHub, or contribute to open source components.',
    href: GITHUB,
    cta: 'Contribute on GitHub',
  },
  {
    label: 'RESEARCHERS',
    title: 'Are you a researcher or data practitioner?',
    description:
      'Share your expertise on the Forum and give feedback on features and workflows.',
    href: FORUM,
    cta: 'Join the Forum',
  },
];

function HeroVisual() {
  return (
    <div
      className="hero-visual"
      aria-label="An illustrated connected globe with a sample field observation"
    >
      <FieldGlobe />
      <img className="hero-avatar" src={asset('/brand/avatar.png')} alt="" />
      <img className="hero-bird" src={asset('/brand/birdie.png')} alt="" />
      <div className="sync-card">
        <span className="sync-card-icon">
          <Icon name="check" size="var(--icon-size-site-18)" />
        </span>
        <div>
          <strong>Ready to sync</strong>
          <span>When a connection returns.</span>
        </div>
      </div>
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
      <section className="hero container" aria-labelledby="hero-title">
        <div className="hero-copy">
          <div className="hero-badge">
            <span className="status-dot" /> OPEN SOURCE · OFFLINE FIRST{' '}
            <Icon name="diagonal" size="var(--icon-size-site-13)" />
          </div>
          <h1 id="hero-title">
            A symphony
            <br />
            of data
            <br />
            <span className="anywhere">
              instruments
              <svg
                viewBox="0 0 470 22"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path d="M5 15Q210-1 465 11M43 20Q260 7 405 17" />
              </svg>
            </span>
          </h1>
          <p className="hero-description">
            to support your data collection and analysis.
            <br className="desktop-break" /> Formulus stores observations on the
            phone. Synkronus brings them together when a connection returns.
          </p>
          <p className="hero-subtext">
            ODE is pronounced like “code”, without the “C.”
          </p>
          <div className="hero-actions">
            <a className="button button-lime" href="#get-started">
              Get the field tools{' '}
              <Icon name="diagonal" size="var(--icon-size-site-19)" />
            </a>
          </div>
          <div className="hero-footnote">
            <span>
              <Icon name="check" size="var(--icon-size-site-13)" />{' '}
              Offline-first
            </span>
            <span>
              <Icon name="check" size="var(--icon-size-site-13)" />{' '}
              Self-hostable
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
        className="platform-section section-space container"
        id="platform"
        aria-labelledby="platform-title"
      >
        <div className="section-heading">
          <div>
            <span className="eyebrow">BETTER TOGETHER</span>
            <h2 id="platform-title">
              Different instruments.
              <br />
              <span className="serif-word">One ensemble.</span>
            </h2>
          </div>
          <p>
            ODE is flexible by design, and applications built using the ODE
            framework support an exceptional range of features and data
            collection scenarios. The tools share one API, so you can collect,
            sync, and export without switching stacks.
          </p>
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
            <span className="workflow-art-grid" aria-hidden="true" />
            <img
              key={activeWorkflow}
              className="workflow-mascot"
              src={asset(
                [
                  '/brand/field.png',
                  '/brand/developer.png',
                  '/brand/planner.png',
                ][activeWorkflow],
              )}
              alt=""
            />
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
        className="container section-space page-section"
        aria-labelledby="more-title"
      >
        <div className="section-heading">
          <div>
            <span className="eyebrow">ABOUT ODE</span>
            <h2 id="more-title">
              The Open
              <br />
              <span className="serif-word">Data Ensemble.</span>
            </h2>
          </div>
          <p>
            A comprehensive platform for building sophisticated data collection
            instruments. It provides a collection of open source technologies
            and resources that help you build and deploy digital tools for
            mobile data collection.
          </p>
        </div>
        <LinkList items={moreLinks} />
      </section>
      <EventTeaser />
      <Testimonials />
      <section
        className="container section-space page-section"
        aria-labelledby="involved-title"
      >
        <div className="section-heading">
          <div>
            <span className="eyebrow">GET INVOLVED</span>
            <h2 id="involved-title">
              Join the
              <br />
              <span className="serif-word">ODE Community.</span>
            </h2>
          </div>
          <p>
            A space for developers, data scientists, researchers, and innovators
            to share knowledge, help other users, and explore new opportunities
            for learning and collaboration.
          </p>
        </div>
        <LinkList items={involvedLinks} />
      </section>
      <section
        className="cta-section"
        id="get-started"
        aria-labelledby="cta-title"
      >
        <div className="container cta-inner">
          <span className="eyebrow">
            <span className="status-dot" /> GET THE TOOLS
          </span>
          <h2 id="cta-title">
            Take ODE
            <br />
            <span className="serif-word">into the field.</span>
          </h2>
          <p>Read the docs, or download a release and try it on a device.</p>
          <div className="cta-actions">
            <a
              className="button button-dark"
              href={docs.gettingStarted}
              target="_blank"
              rel="noreferrer"
            >
              Get started with ODE{' '}
              <Icon name="diagonal" size="var(--icon-size-site-19)" />
            </a>
            <a
              className="button button-outline"
              href={DOWNLOADS}
              target="_blank"
              rel="noreferrer"
            >
              Get the latest release{' '}
              <Icon name="arrow" size="var(--icon-size-site-18)" />
            </a>
          </div>
          <form
            className="newsletter-form"
            action={NEWSLETTER_FORM}
            method="post"
          >
            <label htmlFor="newsletter-email">
              Sign up for the ODE newsletter to get the latest updates.
            </label>
            <div>
              <input
                id="newsletter-email"
                type="email"
                name="email_address"
                placeholder="Email address"
                autoComplete="email"
                required
              />
              <button className="button button-dark" type="submit">
                Subscribe
              </button>
            </div>
          </form>
        </div>
      </section>
    </>
  );
}
