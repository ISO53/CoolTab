<template>
    <footer class="footer">
        <div class="footer-bg-text" aria-hidden="true">COOLTAB</div>

        <div class="container footer-content">
            <div class="footer-left">
                <h3>CoolTab</h3>
                <p class="footer-desc">Your browser's new tab, but cooler.</p>
                <div class="footer-meta">
                    <p>&copy; {{ new Date().getFullYear() }} CoolTab.</p>
                </div>
            </div>

            <div class="footer-links-grid">
                <div class="footer-column">
                    <h4 class="fig-label">Navigation</h4>
                    <SiteLink to="/">Home</SiteLink>
                    <SiteLink to="/style">Styles</SiteLink>
                    <SiteLink to="/benchmarks">Benchmarks</SiteLink>
                    <SiteLink to="/releases">Releases</SiteLink>
                </div>

                <div class="footer-column">
                    <h4 class="fig-label">Download</h4>
                    <a
                        href="https://chromewebstore.google.com/detail/cool-tab/kngdmmkbgfgogddahgjgeeigcellojog?utm_source=cooltab_website&utm_medium=footer&utm_campaign=footer_links"
                        target="_blank"
                        rel="noopener noreferrer"
                    >Chrome Web Store</a>
                    <a
                        href="https://addons.mozilla.org/addon/cooltab/?utm_source=cooltab_website&utm_medium=footer&utm_campaign=footer_links"
                        target="_blank"
                        rel="noopener noreferrer"
                    >Firefox Add-ons</a>
                </div>

                <div class="footer-column">
                    <h4 class="fig-label">Community</h4>
                    <a href="https://github.com/ISO53/CoolTab" target="_blank" rel="noopener noreferrer">GitHub</a>
                    <a href="https://github.com/ISO53" target="_blank" rel="noopener noreferrer">Developer</a>
                </div>
            </div>
        </div>
    </footer>
</template>

<script setup>
import SiteLink from './SiteLink.vue'
</script>

<style scoped>
.footer {
    position: relative;
    margin-top: 120px;
    padding: 96px 0 88px;
    border-top: 1px solid var(--border);
    overflow: hidden;
}

.footer-bg-text {
    position: absolute;
    bottom: -18px;
    left: 50%;
    transform: translateX(-50%);
    font-family: var(--font-display);
    font-size: clamp(6rem, 18vw, 18rem);
    font-weight: 500;
    letter-spacing: -0.055em;
    line-height: 0.8;
    text-align: center;
    text-transform: uppercase;
    color: rgba(255, 255, 255, 0.045);
    user-select: none;
    pointer-events: none;
    z-index: 0;
    white-space: nowrap;
    mask-image: linear-gradient(180deg, rgba(0, 0, 0, 1) 0%, rgba(0, 0, 0, 0.12) 100%);
    -webkit-mask-image: linear-gradient(180deg, rgba(0, 0, 0, 1) 0%, rgba(0, 0, 0, 0.12) 100%);
}

.footer-content {
    position: relative;
    z-index: 1;
    display: flex;
    justify-content: space-between;
    gap: 64px;
}

.footer-left {
    flex: 1.2;
    max-width: 400px;
}

.footer-left h3 {
    font-size: 1.75rem;
    font-weight: 500;
    letter-spacing: -0.02em;
    margin-bottom: 10px;
    color: var(--text-main);
}

.footer-desc {
    color: var(--text-muted);
    font-size: 1.05rem;
    margin-bottom: 14px;
}

.footer-meta {
    color: rgba(255, 255, 255, 0.3);
    font-size: 0.8rem;
    font-family: var(--font-mono);
    letter-spacing: 0.04em;
}

.footer-links-grid {
    flex: 1.8;
    display: flex;
    gap: 64px;
    justify-content: flex-end;
}

.footer-column {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.footer-column h4 {
    margin-bottom: 4px;
}

.footer-column a {
    color: var(--text-muted);
    font-size: 0.95rem;
    transition: color var(--transition);
    width: max-content;
}

.footer-column a:hover {
    color: var(--text-main);
}

@media (max-width: 768px) {
    .footer {
        padding: 72px 0 64px;
        margin-top: 80px;
    }

    .footer-content {
        flex-direction: column;
        gap: 40px;
    }

    .footer-left {
        max-width: 100%;
    }

    .footer-links-grid {
        justify-content: flex-start;
        gap: 48px;
    }

    .footer-bg-text {
        bottom: -10px;
        font-size: clamp(4.5rem, 20vw, 9rem);
    }
}
</style>
