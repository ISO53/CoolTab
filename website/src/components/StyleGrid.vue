<template>
    <div class="style-grid">
        <div v-if="loading" class="loading">Loading styles...</div>
        <template v-else>
            <article
                v-for="(style, index) in styles"
                :key="style._id"
                class="style-card"
                :class="getBentoClass(index)"
            >
                <img
                    :src="style.preview"
                    :alt="`${style.name} - CoolTab community theme`"
                    class="style-image"
                    loading="lazy"
                    decoding="async"
                />
                <div class="card-overlay">
                    <strong>{{ style.name }}</strong>
                    <span>{{ formatDate(style.createdAt) }}</span>
                </div>
            </article>

            <div v-if="loadingMore" class="loading">Loading more styles...</div>
        </template>
    </div>

    <!-- Load more failed -->
    <div v-if="loadMoreError" class="load-more-error">
        <p>Couldn't load more styles</p>
        <button @click="loadMore">Retry</button>
    </div>

    <!-- Infinite scroll sentinel -->
    <div v-else-if="hasMore" ref="sentinel" class="sentinel"></div>
</template>

<script setup>
import { ref, nextTick, onMounted, onBeforeUnmount } from "vue";

const API_URL = "https://cool-tab-api.vercel.app/api/get-styles";
const PAGE_SIZE = 12;

const styles = ref([]);
const loading = ref(true);
const page = ref(1);
const hasMore = ref(false);
const loadingMore = ref(false);
const loadMoreError = ref(false);
const sentinel = ref(null);
let observer = null;

// Deterministic Styles 03 magazine bento rhythm:
// Repeating 5-card pattern: [8-col hero + two stacked 4-col minis] followed by [two 6-col halves].
// Tail remainders stay balanced so the bottom row never ends with awkward gaps.
const getBentoClass = (index) => {
    const total = styles.value.length;
    const groupStart = Math.floor(index / 5) * 5;
    const pos = index % 5;
    const remaining = total - groupStart;

    if (remaining >= 5) {
        if (pos === 0) return "bento-wide";
        if (pos === 1 || pos === 2) return "bento-mini";
        return "bento-half";
    }

    if (remaining === 4) return "bento-half";
    if (remaining === 3) return pos === 0 ? "bento-wide" : "bento-mini";
    if (remaining === 2) return "bento-half";
    return "bento-full";
};

const formatDate = (dateString) => {
    if (!dateString) return "Unknown date";
    return new Date(dateString).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
};

const observeSentinel = () => {
    if (!hasMore.value || loadMoreError.value) return;
    const el = sentinel.value;
    if (!el) return;
    if (!observer) {
        observer = new IntersectionObserver(
            (entries) => {
                if (entries.some((entry) => entry.isIntersecting)) loadMore();
            },
            { rootMargin: "400px" }
        );
    }
    observer.observe(el);
};

const loadMore = async () => {
    if (loadingMore.value || !hasMore.value) return;
    loadingMore.value = true;
    loadMoreError.value = false;
    observer?.disconnect();
    try {
        const nextPage = page.value + 1;
        const response = await fetch(`${API_URL}?type=basic&page=${nextPage}&limit=${PAGE_SIZE}`);
        if (response.ok) {
            const data = await response.json();
            const incoming = data.styles ?? data;
            const seen = new Set(styles.value.map((s) => s._id));
            const fresh = incoming.filter((s) => !seen.has(s._id));
            styles.value.push(...fresh);
            page.value = nextPage;
            hasMore.value = data.hasMore ?? false;
        } else {
            loadMoreError.value = true;
        }
    } catch (error) {
        console.error("Error loading more styles:", error);
        loadMoreError.value = true;
    } finally {
        loadingMore.value = false;
        nextTick(observeSentinel);
    }
};

onMounted(async () => {
    try {
        const response = await fetch(`${API_URL}?type=basic&page=1&limit=${PAGE_SIZE}`);
        if (response.ok) {
            const data = await response.json();
            const incoming = data.styles ?? data;
            styles.value = incoming;
            hasMore.value = data.hasMore ?? false;
        }
    } catch (error) {
        console.error("Error fetching styles:", error);
    } finally {
        loading.value = false;
    }
    nextTick(observeSentinel);
});

onBeforeUnmount(() => {
    observer?.disconnect();
    observer = null;
});
</script>

<style scoped>
.style-grid {
    display: grid;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    gap: 14px;
    max-width: 1400px;
    margin: 0 auto;
}

.loading {
    grid-column: 1 / -1;
    text-align: center;
    padding: 100px;
    font-size: 1.2rem;
    color: var(--text-muted);
}

.sentinel {
    width: 100%;
    height: 1px;
}

.load-more-error {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    padding: 40px 20px;
    color: var(--text-muted);
}

.load-more-error p {
    margin: 0;
    font-size: 0.95rem;
}

.load-more-error button {
    padding: 8px 18px;
    border-radius: 8px;
    background: transparent;
    border: 1px solid rgba(255, 255, 255, 0.15);
    color: inherit;
    cursor: pointer;
    font-size: 0.85rem;
    transition: border-color 200ms ease, color 200ms ease;
}

.load-more-error button:hover {
    border-color: rgba(255, 255, 255, 0.45);
}

.style-card {
    position: relative;
    border-radius: 10px;
    overflow: hidden;
    border: 1px solid var(--border);
    background: #08080A;
    transition: border-color 200ms ease;
}

.style-card:hover {
    border-color: var(--border-hover);
}

.bento-wide {
    grid-column: span 8;
    grid-row: span 2;
}

.bento-mini {
    grid-column: span 4;
    aspect-ratio: 1920 / 877;
}

.bento-half {
    grid-column: span 6;
    aspect-ratio: 1920 / 877;
}

.bento-full {
    grid-column: span 12;
    aspect-ratio: 1920 / 877;
}

.style-image {
    width: 100%;
    height: 100%;
    display: block;
    object-fit: cover;
    transition: transform 420ms cubic-bezier(0.16, 1, 0.3, 1);
}

.style-card:hover .style-image {
    transform: scale(1.03);
}

.card-overlay {
    position: absolute;
    inset: auto 0 0 0;
    padding: 28px 18px 14px;
    background: linear-gradient(180deg, transparent 0%, rgba(10, 10, 11, 0.88) 100%);
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 12px;
    pointer-events: none;
}

.card-overlay strong {
    font-family: var(--font-display);
    font-size: 0.96rem;
    font-weight: 500;
    color: var(--text-main);
    line-height: 1.25;
}

.card-overlay span {
    font-family: var(--font-mono);
    font-size: 0.7rem;
    color: rgba(242, 242, 240, 0.65);
    white-space: nowrap;
}

@media (prefers-reduced-motion: reduce) {
    .style-image {
        transition: none;
    }

    .style-card:hover .style-image {
        transform: none;
    }
}

@media (max-width: 960px) {
    .bento-wide {
        grid-column: span 12;
        grid-row: span 1;
        aspect-ratio: 1920 / 877;
    }

    .bento-mini,
    .bento-half {
        grid-column: span 6;
    }
}

@media (max-width: 600px) {
    .bento-wide,
    .bento-mini,
    .bento-half,
    .bento-full {
        grid-column: span 12;
        grid-row: span 1;
        aspect-ratio: 1920 / 877;
    }
}
</style>
