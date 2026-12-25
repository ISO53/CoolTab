<template>
	<div class="feedback-page container">
		<div class="split-layout">
			<!-- Left side: Intro -->
			<div class="left-content animate-fade-in">
				<span v-if="extensionVersion" class="version-pill mono">
					CoolTab v{{ extensionVersion }}
				</span>
				<h1 id="feedback-page-heading" class="gradient-text">
					Help shape CoolTab
				</h1>
				<p class="subtitle">
					Your honest ratings and ideas directly guide what we polish
					and build next. Takes less than a minute, with no account or
					tracking required.
				</p>
			</div>

			<!-- Right side: Survey Form / Success -->
			<div>
				<div v-if="!submitted" class="survey-card" key="form">
					<form
						method="POST"
						novalidate
						aria-labelledby="feedback-page-heading"
						@submit.prevent="submitFeedback"
					>
						<!-- Honeypot field for bot protection -->
						<div class="honeypot" aria-hidden="true">
							<label for="feedback-website">Website</label>
							<input
								id="feedback-website"
								v-model="honeypot"
								name="website"
								type="text"
								tabindex="-1"
								autocomplete="off"
							/>
						</div>

						<!-- Section 1: 5-Star Category Ratings -->
						<div class="survey-section">
							<h2 class="section-title">Rate your experience</h2>
							<p class="section-desc">
								Rate all 5 areas. Adding a short note is optional.
							</p>

							<div class="ratings-list">
								<fieldset
									v-for="cat in categories"
									:key="cat.key"
									class="rating-card"
									:class="{
										rated: ratings[cat.key] > 0,
										'has-error': validationAttempted && !ratings[cat.key],
									}"
								>
									<legend class="visually-hidden">
										{{ cat.label }} rating (required)
									</legend>

									<div class="rating-row">
										<div class="rating-info">
											<span
												class="rating-icon"
												aria-hidden="true"
												v-html="cat.icon"
											></span>
											<div class="rating-text">
												<span class="rating-label">
													{{ cat.label }}
													<span class="req-mark" aria-hidden="true">*</span>
												</span>
												<span class="rating-sublabel">
													{{ cat.sublabel }}
												</span>
											</div>
										</div>

										<div class="star-control">
											<div
												class="stars-group"
												@mouseleave="hoverRatings[cat.key] = 0"
											>
												<template v-for="star in 5" :key="star">
													<input
														:id="`rating-${cat.key}-${star}`"
														:ref="(el) => setRatingRef(cat.key, star, el)"
														type="radio"
														:name="`rating-${cat.key}`"
														:value="star"
														v-model.number="ratings[cat.key]"
														required
														class="visually-hidden star-input"
														:aria-invalid="
															validationAttempted && !ratings[cat.key]
																? 'true'
																: 'false'
														"
														@change="onRateCategory(cat.key, star)"
													/>
													<label
														:for="`rating-${cat.key}-${star}`"
														class="star-label"
														:class="{
															active:
																star <=
																(hoverRatings[cat.key] || ratings[cat.key]),
														}"
														@mouseenter="hoverRatings[cat.key] = star"
													>
														<svg
															class="star-svg"
															viewBox="0 0 24 24"
															fill="currentColor"
															stroke="currentColor"
															stroke-width="1.6"
															stroke-linecap="round"
															stroke-linejoin="round"
															aria-hidden="true"
														>
															<polygon
																points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"
															/>
														</svg>
														<span class="visually-hidden">
															{{ star }} {{ star === 1 ? "star" : "stars" }}
														</span>
													</label>
												</template>
											</div>
											<span
												class="score-caption mono"
												:class="{ visible: ratings[cat.key] > 0 }"
											>
												{{
													ratings[cat.key]
														? SCORE_LABELS[ratings[cat.key]]
														: "Select"
												}}
											</span>
										</div>
									</div>

									<!-- Optional explanation: auto-expanded for 1–3 stars, toggleable for 4–5 stars -->
									<div
										v-if="ratings[cat.key] > 0"
										class="note-area"
									>
										<button
											v-if="ratings[cat.key] >= 4"
											type="button"
											class="note-toggle-btn"
											:aria-expanded="Boolean(noteExpanded[cat.key])"
											:aria-controls="`note-${cat.key}`"
											@click="toggleNote(cat.key)"
										>
											<span>{{
												noteExpanded[cat.key]
													? "Hide note"
													: "+ Add a note (optional)"
											}}</span>
										</button>

										<div
											v-if="isNoteVisible(cat.key)"
											class="note-input-wrap"
										>
											<label
												:for="`note-${cat.key}`"
												class="visually-hidden"
											>
												Optional explanation for {{ cat.label }}
											</label>
											<textarea
												:id="`note-${cat.key}`"
												v-model="explanations[cat.key]"
												:name="`explanation-${cat.key}`"
												:placeholder="
													ratings[cat.key] <= 3
														? cat.lowPlaceholder
														: cat.highPlaceholder
												"
												class="detail-textarea"
												maxlength="1000"
												rows="2"
											></textarea>
										</div>
									</div>
								</fieldset>
							</div>
						</div>

						<!-- Section 2: How You Use CoolTab -->
						<div class="survey-section">
							<h2 class="section-title">How you use CoolTab</h2>
							<p class="section-desc">
								Quick taps to help us prioritize the right widgets and controls
							</p>

							<!-- Favorite widgets (optional multi-select) -->
							<fieldset class="question-block">
								<legend class="question-legend">
									Which widgets do you use &amp; enjoy most?
									<span class="optional-tag">(optional)</span>
								</legend>
								<div class="widget-chips-grid">
									<div
										v-for="widget in widgetOptions"
										:key="widget"
										class="chip-item"
									>
										<input
											:id="`widget-${slugify(widget)}`"
											type="checkbox"
											name="favoriteWidgets"
											:value="widget"
											v-model="favoriteWidgets"
											class="visually-hidden chip-input"
										/>
										<label
											:for="`widget-${slugify(widget)}`"
											class="chip-label"
										>
											<svg
												class="chip-check"
												viewBox="0 0 24 24"
												fill="none"
												stroke="currentColor"
												stroke-width="3"
												stroke-linecap="round"
												stroke-linejoin="round"
												aria-hidden="true"
											>
												<polyline points="20 6 9 17 4 12" />
											</svg>
											<span>{{ widget }}</span>
										</label>
									</div>
								</div>
							</fieldset>

							<!-- Sidebar customization frequency (required) -->
							<fieldset
								class="question-block"
								:class="{ 'has-error': validationAttempted && !sidebarFrequency }"
							>
								<legend class="question-legend">
									How often do you tweak customization settings in the sidebar?
									<span class="req-mark" aria-hidden="true">*</span>
								</legend>
								<div class="freq-grid">
									<div
										v-for="(opt, idx) in frequencyOptions"
										:key="opt.value"
										class="freq-item"
									>
										<input
											:id="`sidebar-freq-${opt.value}`"
											:ref="(el) => { if (idx === 0) firstSidebarRadio = el }"
											type="radio"
											name="sidebarFrequency"
											:value="opt.value"
											v-model="sidebarFrequency"
											required
											class="visually-hidden freq-input"
											:aria-invalid="
												validationAttempted && !sidebarFrequency
													? 'true'
													: 'false'
											"
											@change="clearErrorIfResolved"
										/>
										<label
											:for="`sidebar-freq-${opt.value}`"
											class="freq-label"
										>
											{{ opt.label }}
										</label>
									</div>
								</div>
							</fieldset>

							<!-- Rearrange / resize frequency (required) -->
							<fieldset
								class="question-block"
								:class="{ 'has-error': validationAttempted && !layoutFrequency }"
							>
								<legend class="question-legend">
									How often do you rearrange or resize widgets?
									<span class="req-mark" aria-hidden="true">*</span>
								</legend>
								<div class="freq-grid">
									<div
										v-for="(opt, idx) in frequencyOptions"
										:key="opt.value"
										class="freq-item"
									>
										<input
											:id="`layout-freq-${opt.value}`"
											:ref="(el) => { if (idx === 0) firstLayoutRadio = el }"
											type="radio"
											name="layoutFrequency"
											:value="opt.value"
											v-model="layoutFrequency"
											required
											class="visually-hidden freq-input"
											:aria-invalid="
												validationAttempted && !layoutFrequency
													? 'true'
													: 'false'
											"
											@change="clearErrorIfResolved"
										/>
										<label
											:for="`layout-freq-${opt.value}`"
											class="freq-label"
										>
											{{ opt.label }}
										</label>
									</div>
								</div>
							</fieldset>
						</div>

						<!-- Section 3: Feature Wishes & Follow-up -->
						<div class="survey-section">
							<div class="field-block">
								<label for="feature-request" class="field-label">
									Missing a widget or feature?
									<span class="optional-tag">(optional)</span>
								</label>
								<p id="feature-request-hint" class="field-hint">
									Tell us what you wish CoolTab had, or share any other thoughts.
								</p>
								<textarea
									id="feature-request"
									v-model="featureRequest"
									name="featureRequest"
									class="detail-textarea feature-textarea"
									placeholder="e.g., Pomodoro timer, notes, bookmarks bar, RSS feed..."
									maxlength="2000"
									rows="3"
									aria-describedby="feature-request-hint"
								></textarea>
							</div>

							<div class="field-block">
								<label for="feedback-email" class="field-label">
									Email address <span class="optional-tag">(optional)</span>
								</label>
								<p id="feedback-email-hint" class="field-hint">
									Leave your email if you'd like us to follow up on your ideas.
								</p>
								<input
									id="feedback-email"
									ref="emailInput"
									v-model="email"
									name="email"
									type="email"
									class="email-input"
									placeholder="you@example.com"
									autocomplete="email"
									autocorrect="off"
									autocapitalize="none"
									spellcheck="false"
									enterkeyhint="done"
									maxlength="254"
									:aria-describedby="
										emailInvalid
											? 'feedback-email-hint feedback-email-error'
											: 'feedback-email-hint'
									"
									:aria-invalid="emailInvalid ? 'true' : 'false'"
									@blur="onEmailBlur"
									@input="onEmailInput"
								/>
								<p
									v-if="emailInvalid"
									id="feedback-email-error"
									class="inline-field-error"
								>
									Please enter a valid email address or leave it blank.
								</p>
							</div>
						</div>

						<div v-if="errorMsg" class="error-banner" role="alert">
							{{ errorMsg }}
						</div>

						<div class="action-section">
							<button
								type="submit"
								class="btn-primary submit-btn"
								:disabled="submitting"
							>
								<span v-if="submitting" class="spinner" aria-hidden="true"></span>
								<span v-else>Submit Feedback</span>
							</button>
							<SiteLink to="/" class="back-link">Return to Home</SiteLink>
						</div>
					</form>
				</div>

				<!-- Success view -->
				<div v-else class="success-card" key="success" role="status">
					<div class="success-content">
						<div class="success-icon-wrapper" aria-hidden="true">
							<svg
								class="success-check-svg"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								stroke-width="1.5"
								stroke-linecap="round"
								stroke-linejoin="round"
							>
								<circle cx="12" cy="12" r="10" class="circle-draw" />
								<polyline points="16 9 11 14 8 11" class="check-draw" />
							</svg>
						</div>
						<h2 ref="successHeading" tabindex="-1" class="success-title">
							Thanks for your feedback
						</h2>
						<p class="success-desc">
							<template v-if="submittedEmail">
								We really appreciate you taking the time to help make CoolTab
								better, and we'll follow up at {{ submittedEmail }} if needed.
							</template>
							<template v-else>
								We really appreciate you taking the time to help make CoolTab
								better. Every response goes straight to shaping future releases.
							</template>
						</p>
						<div class="success-actions">
							<a
								href="https://github.com/ISO53/CoolTab"
								target="_blank"
								rel="noopener noreferrer"
								class="btn-secondary"
							>
								Check GitHub
							</a>
							<SiteLink to="/" class="btn-primary">
								Return to Home
							</SiteLink>
						</div>
					</div>
				</div>
			</div>
		</div>
	</div>
</template>

<script setup>
import { ref, reactive, nextTick, onMounted } from "vue";
import SiteLink from "../components/SiteLink.vue";

const SCORE_LABELS = {
	1: "1/5 · Poor",
	2: "2/5 · Fair",
	3: "3/5 · Good",
	4: "4/5 · Great",
	5: "5/5 · Love it",
};

const categories = [
	{
		key: "look_and_feel",
		label: "Look & Feel",
		sublabel: "Visual design, themes, wallpapers, and overall aesthetics",
		lowPlaceholder: "What didn't click visually? (optional)",
		highPlaceholder: "What do you like most about the look & feel? (optional)",
		icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/></svg>`,
	},
	{
		key: "ease_of_use",
		label: "Ease of Use",
		sublabel: "How intuitive it is to set up, navigate, and manage",
		lowPlaceholder: "What felt confusing or clunky? (optional)",
		highPlaceholder: "What feels especially smooth to use? (optional)",
		icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"/><path d="m9 12 2 2 4-4"/></svg>`,
	},
	{
		key: "widgets_and_features",
		label: "Widgets & Features",
		sublabel: "Usefulness and variety of clocks, weather, stocks, links, and more",
		lowPlaceholder: "Which widgets or features fell short? (optional)",
		highPlaceholder: "Which widgets or features are most useful to you? (optional)",
		icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>`,
	},
	{
		key: "customization",
		label: "Customization",
		sublabel: "Control over layout, colors, styles, and personalizing your tab",
		lowPlaceholder: "What customization options do you feel are missing? (optional)",
		highPlaceholder: "What customization features do you enjoy most? (optional)",
		icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="21" x2="14" y1="4" y2="4"/><line x1="10" x2="3" y1="4" y2="4"/><line x1="21" x2="12" y1="12" y2="12"/><line x1="8" x2="3" y1="12" y2="12"/><line x1="21" x2="16" y1="20" y2="20"/><line x1="12" x2="3" y1="20" y2="20"/><line x1="14" x2="14" y1="2" y2="6"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="16" x2="16" y1="18" y2="22"/></svg>`,
	},
	{
		key: "performance",
		label: "Performance & Reliability",
		sublabel: "New-tab load speed, smoothness, and bug-free stability",
		lowPlaceholder: "Did you notice lag, glitches, or bugs? (optional)",
		highPlaceholder: "Anything notable about speed or stability? (optional)",
		icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
	},
];

const widgetOptions = [
	"Search Bar",
	"Quick Links",
	"Todo List",
	"Analog Clock",
	"Digital Clock",
	"Calendar",
	"Monthly Calendar",
	"Daily Weather",
	"Hourly Weather",
	"Weekly Weather",
	"Stock",
	"Large Stock",
	"Location",
];

const frequencyOptions = [
	{ value: "never", label: "Never" },
	{ value: "setup_only", label: "Once during setup" },
	{ value: "occasionally", label: "Occasionally" },
	{ value: "often", label: "Often" },
];

const submitted = ref(false);
const submitting = ref(false);
const validationAttempted = ref(false);
const errorMsg = ref("");
const extensionVersion = ref("");
const honeypot = ref("");

const ratings = reactive(
	Object.fromEntries(categories.map((c) => [c.key, 0])),
);
const hoverRatings = reactive(
	Object.fromEntries(categories.map((c) => [c.key, 0])),
);
const explanations = reactive(
	Object.fromEntries(categories.map((c) => [c.key, ""])),
);
const noteExpanded = reactive(
	Object.fromEntries(categories.map((c) => [c.key, false])),
);

const favoriteWidgets = ref([]);
const sidebarFrequency = ref("");
const layoutFrequency = ref("");
const featureRequest = ref("");
const email = ref("");
const submittedEmail = ref("");
const emailInvalid = ref(false);

const emailInput = ref(null);
const successHeading = ref(null);
const firstSidebarRadio = ref(null);
const firstLayoutRadio = ref(null);
const firstRatingRadios = {};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const slugify = (str) => str.toLowerCase().replace(/[^a-z0-9]+/g, "-");

const setRatingRef = (key, star, el) => {
	if (star === 1 && el) {
		firstRatingRadios[key] = el;
	}
};

const isNoteVisible = (key) => {
	const score = ratings[key];
	if (!score) return false;
	return score <= 3 || Boolean(noteExpanded[key]);
};

const onRateCategory = (key, score) => {
	if (score <= 3) {
		noteExpanded[key] = true;
	}
	clearErrorIfResolved();
};

const toggleNote = (key) => {
	noteExpanded[key] = !noteExpanded[key];
};

const clearErrorIfResolved = () => {
	if (!errorMsg.value) return;
	const allRated = categories.every((c) => ratings[c.key] >= 1 && ratings[c.key] <= 5);
	if (allRated && sidebarFrequency.value && layoutFrequency.value && !emailInvalid.value) {
		errorMsg.value = "";
	}
};

const onEmailBlur = () => {
	const trimmed = email.value.trim();
	emailInvalid.value = Boolean(trimmed && !EMAIL_PATTERN.test(trimmed));
};

const onEmailInput = () => {
	if (emailInvalid.value) {
		emailInvalid.value = false;
		if (errorMsg.value.toLowerCase().includes("email")) {
			errorMsg.value = "";
		}
	}
};

onMounted(() => {
	const params = new URLSearchParams(window.location.search);
	const v = (params.get("v") || "").trim().slice(0, 32);
	if (v && /^[0-9a-zA-Z._-]+$/.test(v)) {
		extensionVersion.value = v;
	}
});

const submitFeedback = async () => {
	validationAttempted.value = true;

	const firstMissingCategory = categories.find(
		(c) => !ratings[c.key] || ratings[c.key] < 1 || ratings[c.key] > 5,
	);
	if (firstMissingCategory) {
		errorMsg.value = `Please rate all categories (missing "${firstMissingCategory.label}").`;
		firstRatingRadios[firstMissingCategory.key]?.focus();
		return;
	}

	if (!sidebarFrequency.value) {
		errorMsg.value = "Please select how often you tweak sidebar customization settings.";
		firstSidebarRadio.value?.focus();
		return;
	}

	if (!layoutFrequency.value) {
		errorMsg.value = "Please select how often you rearrange or resize widgets.";
		firstLayoutRadio.value?.focus();
		return;
	}

	const trimmedEmail = email.value.trim();
	if (trimmedEmail && !EMAIL_PATTERN.test(trimmedEmail)) {
		emailInvalid.value = true;
		errorMsg.value = "Please enter a valid email address or leave it blank.";
		emailInput.value?.focus();
		return;
	}

	emailInvalid.value = false;
	submitting.value = true;
	errorMsg.value = "";

	const ratingsPayload = {};
	for (const cat of categories) {
		const trimmedNote = (explanations[cat.key] || "").trim();
		ratingsPayload[cat.key] = {
			score: ratings[cat.key],
			...(trimmedNote ? { explanation: trimmedNote } : {}),
		};
	}

	const trimmedFeature = featureRequest.value.trim();
	const payload = {
		ratings: ratingsPayload,
		favoriteWidgets: favoriteWidgets.value,
		sidebarFrequency: sidebarFrequency.value,
		layoutFrequency: layoutFrequency.value,
		...(trimmedFeature ? { featureRequest: trimmedFeature } : {}),
		...(trimmedEmail ? { email: trimmedEmail } : {}),
		...(extensionVersion.value ? { version: extensionVersion.value } : {}),
		...(honeypot.value ? { website: honeypot.value } : {}),
	};

	try {
		const response = await fetch("https://cool-tab-api.vercel.app/api/user-feedback", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
			},
			body: JSON.stringify(payload),
		});

		if (!response.ok) {
			const errData = await response.json().catch(() => ({}));
			throw new Error(errData.msg || "Failed to submit feedback. Please try again.");
		}

		submittedEmail.value = trimmedEmail;
		submitted.value = true;
		document.title = "Thank You for Your Feedback - CoolTab";
		await nextTick();
		successHeading.value?.focus();
	} catch (err) {
		errorMsg.value = err.message || "An unexpected network error occurred.";
	} finally {
		submitting.value = false;
	}
};
</script>

<style scoped>
.feedback-page {
	padding-bottom: 120px;
	max-width: 1200px !important;
	margin: 0 auto;
}

.split-layout {
	display: grid;
	grid-template-columns: 0.9fr 1.35fr;
	gap: 72px;
	margin-top: 100px;
	align-items: start;
}

.left-content {
	position: sticky;
	top: 132px;
	display: flex;
	flex-direction: column;
	align-items: flex-start;
	text-align: left;
}

.version-pill {
	display: inline-flex;
	align-items: center;
	padding: 5px 10px;
	border-radius: 999px;
	border: 1px solid rgba(255, 255, 255, 0.12);
	background: rgba(255, 255, 255, 0.04);
	color: var(--text-muted);
	margin-bottom: 16px;
}

.gradient-text {
	font-size: 3.35rem;
	font-weight: 700;
	letter-spacing: -0.03em;
	margin-bottom: 18px;
	line-height: 1.12;
	background: linear-gradient(135deg, #ffffff 30%, #8c8c8c 100%);
	-webkit-background-clip: text;
	-webkit-text-fill-color: transparent;
	background-clip: text;
}

.subtitle {
	color: var(--text-muted);
	font-size: 1.1rem;
	line-height: 1.65;
	max-width: 440px;
}

/* Visually hidden utility (canonical clip-path recipe) */
.visually-hidden {
	position: absolute;
	clip-path: inset(50%);
	overflow: hidden;
	width: 1px;
	height: 1px;
	margin: -1px;
	padding: 0;
	border: 0;
	white-space: nowrap;
}

.honeypot {
	position: absolute;
	left: -9999px;
	width: 1px;
	height: 1px;
	overflow: hidden;
	pointer-events: none;
}

.survey-section {
	margin-bottom: 40px;
}

.section-title {
	font-size: 1.65rem;
	font-weight: 600;
	margin-bottom: 6px;
	color: #ffffff;
	letter-spacing: -0.015em;
}

.section-desc {
	font-size: 0.92rem;
	color: var(--text-muted);
	margin-bottom: 20px;
}

.req-mark {
	color: rgba(255, 255, 255, 0.45);
	margin-inline-start: 2px;
}

.optional-tag {
	font-size: 0.85rem;
	font-weight: 400;
	color: var(--text-muted);
}

/* Category rating cards */
.ratings-list {
	display: flex;
	flex-direction: column;
	gap: 12px;
}

.rating-card {
	border: 1px solid rgba(255, 255, 255, 0.08);
	border-radius: 12px;
	background: rgba(255, 255, 255, 0.015);
	padding: 16px 18px;
	margin: 0;
	transition: border-color 0.2s ease, background-color 0.2s ease;
}

.rating-card:hover {
	border-color: rgba(255, 255, 255, 0.16);
	background: rgba(255, 255, 255, 0.025);
}

.rating-card.rated {
	border-color: rgba(255, 255, 255, 0.22);
	background: rgba(255, 255, 255, 0.03);
}

.rating-card.has-error {
	border-color: rgba(239, 68, 68, 0.5);
	background: rgba(239, 68, 68, 0.03);
}

.rating-row {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 16px;
}

.rating-info {
	display: flex;
	align-items: flex-start;
	gap: 12px;
	min-width: 0;
	flex: 1;
}

.rating-icon {
	display: flex;
	align-items: center;
	justify-content: center;
	width: 34px;
	height: 34px;
	border-radius: 8px;
	background: rgba(255, 255, 255, 0.05);
	color: rgba(255, 255, 255, 0.75);
	flex-shrink: 0;
}

.rating-icon :deep(svg) {
	width: 17px;
	height: 17px;
}

.rating-text {
	display: flex;
	flex-direction: column;
	gap: 2px;
}

.rating-label {
	font-size: 0.96rem;
	font-weight: 600;
	color: #ffffff;
}

.rating-sublabel {
	font-size: 0.82rem;
	color: var(--text-muted);
	line-height: 1.38;
}

/* Star control */
.star-control {
	display: flex;
	flex-direction: column;
	align-items: flex-end;
	gap: 4px;
	flex-shrink: 0;
}

.stars-group {
	display: inline-flex;
	align-items: center;
	gap: 2px;
}

.star-label {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	min-inline-size: 34px;
	min-block-size: 34px;
	border-radius: 6px;
	color: rgba(255, 255, 255, 0.16);
	cursor: pointer;
	transition: color 0.15s ease, transform 0.15s ease;
}

.star-label:hover {
	transform: scale(1.1);
}

.star-label.active {
	color: #fbbf24;
}

.star-input:focus-visible + .star-label {
	outline: 2px solid rgba(255, 255, 255, 0.7);
	outline-offset: 2px;
}

.star-svg {
	width: 22px;
	height: 22px;
}

.score-caption {
	font-size: 0.68rem;
	letter-spacing: 0.06em;
	color: rgba(255, 255, 255, 0.32);
	transition: color 0.2s ease;
}

.score-caption.visible {
	color: rgba(251, 191, 36, 0.9);
}

/* Optional category note */
.note-area {
	margin-top: 10px;
}

.note-toggle-btn {
	background: transparent;
	border: none;
	padding: 4px 2px;
	color: var(--text-muted);
	font: inherit;
	font-size: 0.82rem;
	cursor: pointer;
	transition: color 0.15s ease;
}

.note-toggle-btn:hover {
	color: #ffffff;
}

.note-toggle-btn:focus-visible {
	outline: 2px solid rgba(255, 255, 255, 0.6);
	outline-offset: 2px;
	border-radius: 4px;
}

.note-input-wrap {
	margin-top: 6px;
	animation: detail-reveal 0.2s ease;
}

.detail-textarea {
	field-sizing: content;
	width: 100%;
	height: auto;
	min-block-size: 3lh;
	max-block-size: 10lh;
	padding: 12px 14px;
	border-radius: 10px;
	background: rgba(0, 0, 0, 0.35);
	border: 1px solid rgba(255, 255, 255, 0.09);
	color: #ffffff;
	font: inherit;
	font-size: max(1rem, 1em);
	line-height: 1.5;
	resize: vertical;
	transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.feature-textarea {
	min-block-size: 3.5lh;
	max-block-size: 12lh;
}

.detail-textarea::placeholder {
	color: rgba(255, 255, 255, 0.32);
}

.detail-textarea:focus-visible {
	outline: 2px solid rgba(255, 255, 255, 0.45);
	outline-offset: 2px;
	border-color: rgba(255, 255, 255, 0.3);
}

@keyframes detail-reveal {
	from {
		opacity: 0;
		transform: translateY(-4px);
	}
	to {
		opacity: 1;
		transform: translateY(0);
	}
}

/* Section 2: Question blocks */
.question-block {
	border: 1px solid rgba(255, 255, 255, 0.08);
	border-radius: 12px;
	background: rgba(255, 255, 255, 0.015);
	padding: 18px;
	margin: 0 0 14px 0;
	transition: border-color 0.2s ease;
}

.question-block.has-error {
	border-color: rgba(239, 68, 68, 0.5);
	background: rgba(239, 68, 68, 0.03);
}

.question-legend {
	float: left;
	width: 100%;
	font-family: var(--font-display);
	font-size: 0.98rem;
	font-weight: 500;
	color: #ffffff;
	margin-bottom: 14px;
	line-height: 1.4;
}

.question-block::after {
	content: "";
	display: table;
	clear: both;
}

/* Widget multi-select chips */
.widget-chips-grid {
	display: flex;
	flex-wrap: wrap;
	gap: 8px;
	clear: both;
}

.chip-item {
	position: relative;
}

.chip-label {
	display: inline-flex;
	align-items: center;
	gap: 6px;
	min-block-size: 38px;
	padding: 8px 13px;
	border-radius: 999px;
	border: 1px solid rgba(255, 255, 255, 0.1);
	background: rgba(255, 255, 255, 0.02);
	color: var(--text-muted);
	font-size: 0.86rem;
	font-weight: 500;
	cursor: pointer;
	user-select: none;
	transition: all 0.18s ease;
}

.chip-label:hover {
	border-color: rgba(255, 255, 255, 0.25);
	color: #ffffff;
	background: rgba(255, 255, 255, 0.04);
}

.chip-check {
	width: 13px;
	height: 13px;
	display: none;
}

.chip-input:checked + .chip-label {
	background: #ffffff;
	color: #0a0a0b;
	border-color: #ffffff;
}

.chip-input:checked + .chip-label .chip-check {
	display: inline-block;
}

.chip-input:focus-visible + .chip-label {
	outline: 2px solid rgba(255, 255, 255, 0.7);
	outline-offset: 2px;
}

/* Frequency single-select pills */
.freq-grid {
	display: grid;
	grid-template-columns: repeat(4, minmax(0, 1fr));
	gap: 8px;
	clear: both;
}

.freq-item {
	position: relative;
}

.freq-label {
	display: flex;
	align-items: center;
	justify-content: center;
	text-align: center;
	min-block-size: 44px;
	padding: 10px 10px;
	border-radius: 9px;
	border: 1px solid rgba(255, 255, 255, 0.1);
	background: rgba(255, 255, 255, 0.02);
	color: var(--text-muted);
	font-size: 0.86rem;
	font-weight: 500;
	cursor: pointer;
	user-select: none;
	transition: all 0.18s ease;
}

.freq-label:hover {
	border-color: rgba(255, 255, 255, 0.25);
	color: #ffffff;
	background: rgba(255, 255, 255, 0.04);
}

.freq-input:checked + .freq-label {
	background: rgba(255, 255, 255, 0.12);
	border-color: rgba(255, 255, 255, 0.55);
	color: #ffffff;
}

.freq-input:focus-visible + .freq-label {
	outline: 2px solid rgba(255, 255, 255, 0.7);
	outline-offset: 2px;
}

/* Section 3: Feature request & email */
.field-block {
	display: flex;
	flex-direction: column;
	margin-bottom: 24px;
}

.field-label {
	font-family: var(--font-display);
	font-size: 1.05rem;
	font-weight: 600;
	color: #ffffff;
	margin-bottom: 4px;
}

.field-hint {
	font-size: 0.86rem;
	color: var(--text-muted);
	margin: 0 0 10px 0;
	line-height: 1.45;
}

.email-input {
	width: 100%;
	min-height: 48px;
	padding: 12px 14px;
	border-radius: 10px;
	background: rgba(0, 0, 0, 0.35);
	border: 1px solid rgba(255, 255, 255, 0.09);
	color: #ffffff;
	font: inherit;
	font-size: max(1rem, 1em);
	box-sizing: border-box;
	transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.email-input::placeholder {
	color: rgba(255, 255, 255, 0.32);
}

.email-input:focus-visible {
	outline: 2px solid rgba(255, 255, 255, 0.45);
	outline-offset: 2px;
	border-color: rgba(255, 255, 255, 0.3);
}

.email-input:is(:user-invalid, [aria-invalid="true"]) {
	border-color: rgba(239, 68, 68, 0.6);
}

.inline-field-error {
	color: #f87171;
	font-size: 0.85rem;
	margin-top: 6px;
}

.error-banner {
	background: rgba(239, 68, 68, 0.08);
	border: 1px solid rgba(239, 68, 68, 0.25);
	color: #f87171;
	padding: 12px 16px;
	border-radius: 8px;
	margin-bottom: 20px;
	font-size: 0.9rem;
	line-height: 1.45;
}

.action-section {
	display: flex;
	align-items: center;
	gap: 20px;
	margin-top: 20px;
}

.submit-btn {
	min-width: 168px;
	min-height: 46px;
}

.submit-btn:disabled {
	opacity: 0.6;
	cursor: not-allowed;
}

.spinner {
	width: 18px;
	height: 18px;
	border: 2px solid rgba(0, 0, 0, 0.15);
	border-top-color: #000000;
	border-radius: 50%;
	animation: spin 0.8s linear infinite;
}

@keyframes spin {
	to {
		transform: rotate(360deg);
	}
}

.back-link {
	color: var(--text-muted);
	font-size: 0.9rem;
	font-weight: 500;
	transition: color 0.2s ease;
}

.back-link:hover {
	color: #ffffff;
	text-decoration: underline;
}

/* Success card */
.success-card {
	padding: 60px 40px;
	border-radius: 24px;
	text-align: center;
}

.success-content {
	max-width: 440px;
	margin: 0 auto;
	display: flex;
	flex-direction: column;
	align-items: center;
}

.success-icon-wrapper {
	color: #ffffff;
	margin-bottom: 24px;
	display: inline-flex;
	justify-content: center;
	align-items: center;
	width: 72px;
	height: 72px;
	border-radius: 50%;
	background: rgba(255, 255, 255, 0.03);
	border: 1px solid rgba(255, 255, 255, 0.1);
	box-shadow: 0 0 30px rgba(255, 255, 255, 0.05);
}

.success-check-svg {
	width: 38px;
	height: 38px;
}

.circle-draw {
	stroke-dasharray: 63;
	stroke-dashoffset: 63;
	animation: drawCircle 0.6s ease-out forwards;
}

.check-draw {
	stroke-dasharray: 15;
	stroke-dashoffset: 15;
	animation: drawCheck 0.4s ease-out 0.4s forwards;
}

@keyframes drawCircle {
	to {
		stroke-dashoffset: 0;
	}
}

@keyframes drawCheck {
	to {
		stroke-dashoffset: 0;
	}
}

.success-title {
	font-size: 1.8rem;
	font-weight: 700;
	color: #ffffff;
	margin-bottom: 12px;
	letter-spacing: -0.02em;
}

.success-title:focus {
	outline: none;
}

.success-desc {
	color: var(--text-muted);
	font-size: 1rem;
	line-height: 1.55;
	margin-bottom: 32px;
}

.success-actions {
	display: flex;
	gap: 12px;
	width: 100%;
	justify-content: center;
}

@media (pointer: coarse) {
	.star-label {
		min-inline-size: 42px;
		min-block-size: 42px;
	}
	.freq-label {
		min-block-size: 48px;
	}
	.email-input {
		min-height: 52px;
	}
}

@media (max-width: 992px) {
	.split-layout {
		grid-template-columns: 1fr;
		gap: 44px;
		margin-top: 64px;
	}

	.left-content {
		position: static;
		align-items: center;
		text-align: center;
	}

	.gradient-text {
		font-size: 2.6rem;
	}
}

@media (max-width: 640px) {
	.rating-row {
		flex-direction: column;
		align-items: flex-start;
		gap: 12px;
	}

	.star-control {
		align-items: flex-start;
	}

	.freq-grid {
		grid-template-columns: repeat(2, minmax(0, 1fr));
	}

	.success-actions {
		flex-direction: column;
	}
}

@media (prefers-reduced-motion: reduce) {
	.star-label,
	.note-input-wrap,
	.circle-draw,
	.check-draw {
		animation: none;
		transition: none;
	}
	.circle-draw,
	.check-draw {
		stroke-dashoffset: 0;
	}
}
</style>
