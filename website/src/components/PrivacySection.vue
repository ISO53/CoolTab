<template>
    <section id="privacy" class="privacy-section">
        <div class="manifesto-stage">
            <div class="container manifesto-inner">
                <h2 class="manifesto-title">Private by Default, Open by Design</h2>
                <p class="manifesto-lead">
                    We believe your browser data is yours alone. CoolTab operates entirely locally on your device. No
                    tracking, no analytics, no data harvesting. Our code is fully open-source on
                    <a href="https://github.com/iso53/cooltab" target="_blank" rel="noopener noreferrer">Github</a>
                    for anyone to audit, contribute to, or fork. Built by the community, for the community.
                </p>

                <div class="manifesto-pillars">
                    <div class="manifesto-pillar">
                        <strong>Zero Telemetry</strong>
                        <span>No tracking scripts, usage beacons, or third-party analytics bundled anywhere.</span>
                    </div>
                    <div class="manifesto-pillar">
                        <strong>Local First</strong>
                        <span>Layouts, tasks, search history, and custom styles stay strictly inside your browser.</span>
                    </div>
                    <div class="manifesto-pillar">
                        <strong>Open Source</strong>
                        <span>Fully public source code you can review, fork, and verify at any time.</span>
                    </div>
                </div>
            </div>
        </div>
    </section>
</template>

<style scoped>
.privacy-section {
    width: 100%;
    padding: 40px 0;
    scroll-margin-top: 88px;
}

.manifesto-stage {
    position: relative;
    padding: 96px 0;
    text-align: center;
    overflow: hidden;
}

.manifesto-inner {
    display: flex;
    flex-direction: column;
    align-items: center;
}

.manifesto-title {
    font-family: var(--font-display);
    font-size: clamp(2.25rem, 5vw, 3.75rem);
    font-weight: 500;
    letter-spacing: -0.035em;
    line-height: 1.06;
    max-width: 780px;
    margin: 0 auto 22px;
    color: var(--text-main);
}

.manifesto-lead {
    color: var(--text-muted);
    font-size: 1.06rem;
    line-height: 1.7;
    max-width: 640px;
    margin: 0 auto 48px;
}

.manifesto-lead a {
    color: var(--text-main);
    text-decoration: underline;
    text-underline-offset: 4px;
    text-decoration-color: rgba(255, 255, 255, 0.35);
    transition: text-decoration-color var(--transition);
}

.manifesto-lead a:hover {
    text-decoration-color: var(--text-main);
}

.manifesto-pillars {
    width: 100%;
    max-width: 880px;
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    margin: 0 auto;
    border-top: 1px solid var(--border);
    border-bottom: 1px solid var(--border);
}

.manifesto-pillar {
    padding: 26px 24px;
    border-right: 1px solid var(--border);
    text-align: left;
}

.manifesto-pillar:last-child {
    border-right: none;
}

.manifesto-pillar strong {
    display: block;
    font-family: var(--font-display);
    font-size: 1.05rem;
    font-weight: 500;
    color: var(--text-main);
    margin-bottom: 6px;
}

.manifesto-pillar span {
    display: block;
    font-size: 0.9rem;
    color: var(--text-muted);
    line-height: 1.55;
}

@media (max-width: 768px) {
    .manifesto-stage {
        padding: 72px 0;
        text-align: left;
    }

    .manifesto-inner {
        align-items: flex-start;
    }

    .manifesto-title,
    .manifesto-lead {
        margin-left: 0;
        margin-right: 0;
    }

    .manifesto-lead {
        margin-bottom: 36px;
    }

    .manifesto-pillars {
        grid-template-columns: 1fr;
    }

    .manifesto-pillar {
        padding: 20px 0;
        border-right: none;
        border-bottom: 1px solid var(--border);
    }

    .manifesto-pillar:last-child {
        border-bottom: none;
    }
}
</style>
