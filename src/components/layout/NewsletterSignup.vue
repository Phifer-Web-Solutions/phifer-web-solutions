<script setup lang="ts">
import { nextTick, onMounted, ref } from 'vue';
import { RouterLink } from 'vue-router';

/**
 * Footer newsletter signup. Posts to /api/subscribe (netlify/functions/subscribe.ts),
 * which files it in the dashboard inbox; the Pipeline adds it to AWeber.
 */
const ENDPOINT = '/api/subscribe';

const form = ref({ name: '', email: '', website: '' });
const sent = ref(false);
const error = ref('');
const submitting = ref(false);
const errorEl = ref<HTMLElement | null>(null);
// Hidden until the server says signups can be stored, so visitors never meet a form that can't work
const ready = ref(false);
const thanksEl = ref<HTMLElement | null>(null);
let token: string | null = null;

async function fetchToken() {
  try {
    const res = await fetch(ENDPOINT, { cache: 'no-store' });
    const data = res.ok ? await res.json() : {};
    token = data.token ?? null;
    ready.value = data.ready === true;
  } catch {
    token = null;
  }
}

onMounted(fetchToken);

async function showError(message: string) {
  error.value = message;
  await nextTick();
  errorEl.value?.focus();
}

async function subscribe() {
  if (!form.value.email) {
    await showError('Please enter your email address.');
    return;
  }
  error.value = '';
  submitting.value = true;
  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form.value, token }),
    });
    if (res.status === 429) {
      await showError('Too many attempts. Please wait a minute and try again.');
      return;
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      await showError(data.error || 'Something went wrong. Please try again.');
      await fetchToken();
      return;
    }
    sent.value = true;
    await nextTick();
    thanksEl.value?.focus();
  } catch {
    await showError('Something went wrong. Please check your connection and try again.');
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <section v-if="ready || sent" class="newsletter" aria-labelledby="newsletter-heading">
    <div class="newsletter__inner">
      <div class="newsletter__copy">
        <h2 id="newsletter-heading" class="newsletter__heading">One email a month. No jargon.</h2>
        <p class="newsletter__text">
          For the person who ended up in charge of the website. Plain-language tips on keeping your site working,
          owning your accounts, and getting found.
        </p>
      </div>

      <p v-if="sent" ref="thanksEl" tabindex="-1" class="newsletter__thanks" role="status">
        Thanks for subscribing! Keep an eye on your inbox. If AWeber asks you to confirm, click the link so your emails can start.
      </p>

      <form v-else class="newsletter__form" novalidate @submit.prevent="subscribe">
        <div class="newsletter__fields">
          <label class="newsletter__field">
            <span class="newsletter__label">First name <span class="newsletter__optional">(optional)</span></span>
            <input v-model="form.name" type="text" name="name" autocomplete="given-name" maxlength="200" class="newsletter__input" />
          </label>
          <label class="newsletter__field">
            <span class="newsletter__label">Email</span>
            <input
              v-model="form.email"
              type="email"
              name="email"
              autocomplete="email"
              required
              maxlength="200"
              class="newsletter__input"
              :aria-invalid="error ? 'true' : undefined"
              :aria-describedby="error ? 'newsletter-error' : undefined"
            />
          </label>
          <button type="submit" class="newsletter__button" :disabled="submitting">
            {{ submitting ? 'Subscribing…' : 'Subscribe' }}
          </button>
        </div>
        <!-- Honeypot: hidden from people, filled by bots -->
        <label class="newsletter__hp" aria-hidden="true">
          Website <input v-model="form.website" type="text" name="website" tabindex="-1" autocomplete="off" />
        </label>
        <p v-if="error" id="newsletter-error" ref="errorEl" tabindex="-1" class="newsletter__error" role="alert">{{ error }}</p>
        <p class="newsletter__fine">
          Unsubscribe anytime. See the <RouterLink to="/privacy-policy" class="newsletter__link">privacy policy</RouterLink>.
        </p>
      </form>
    </div>
  </section>
</template>

<style scoped>
.newsletter {
  background-color: #f3f4f6;
  border-top: 1px solid #e5e7eb;
  padding: 3rem 1.5rem;
}

.newsletter__inner {
  max-width: 72rem;
  margin: 0 auto;
  display: grid;
  gap: 1.5rem 3rem;
  align-items: center;
}

@media (min-width: 900px) {
  .newsletter__inner {
    grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
  }
}

.newsletter__heading {
  font-family: var(--font-heading);
  font-size: 1.5rem;
  font-weight: 700;
  color: #111827;
  margin-bottom: 0.5rem;
}

.newsletter__text {
  color: #374151;
  line-height: 1.6;
}

.newsletter__fields {
  display: grid;
  gap: 0.75rem;
  align-items: end;
}

@media (min-width: 640px) {
  .newsletter__fields {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr) auto;
  }
}

.newsletter__field {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.newsletter__label {
  font-size: 0.875rem;
  font-weight: 600;
  color: #1f2937;
}

.newsletter__optional {
  font-weight: 400;
  color: #4b5563;
}

.newsletter__input {
  width: 100%;
  padding: 0.625rem 0.75rem;
  border: 1px solid #9ca3af;
  border-radius: 0.5rem;
  background: #ffffff;
  color: #111827;
  font-size: 1rem;
}

.newsletter__input:focus-visible {
  outline: 3px solid var(--color-primary);
  outline-offset: 1px;
}

.newsletter__button {
  padding: 0.65rem 1.5rem;
  border-radius: 0.5rem;
  background-color: var(--color-primary);
  color: #ffffff;
  font-weight: 600;
  font-size: 1rem;
  transition: filter 0.2s ease;
}

.newsletter__button:hover:not(:disabled) {
  filter: brightness(1.1);
}

.newsletter__button:focus-visible {
  outline: 3px dashed var(--color-primary);
  outline-offset: 2px;
}

.newsletter__button:disabled {
  opacity: 0.7;
  cursor: wait;
}

.newsletter__hp {
  position: absolute;
  left: -10000px;
  width: 1px;
  height: 1px;
  overflow: hidden;
}

.newsletter__error {
  margin-top: 0.75rem;
  color: #b91c1c;
  font-weight: 600;
}

.newsletter__fine {
  margin-top: 0.75rem;
  font-size: 0.8125rem;
  color: #4b5563;
}

.newsletter__link {
  text-decoration: underline;
  color: inherit;
}

.newsletter__thanks {
  font-size: 1.125rem;
  font-weight: 600;
  color: #065f46;
}

.newsletter__thanks:focus,
.newsletter__error:focus {
  outline: none;
}
</style>
