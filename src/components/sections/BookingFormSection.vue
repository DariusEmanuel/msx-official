<script setup lang="ts">
import { reactive, ref } from "vue";
import HeadlineForSection from "@/components/base/HeadlineForSection.vue";

const submitted = ref(false);
const submitting = ref(false);
const submitError = ref<string | null>(null);

const form = reactive({
  name: "",
  email: "",
  phone: "+40",
  event_date: "",
  location: "",
  event_type: "",
  message: "",
});

async function onSubmit() {
  submitted.value = false;
  submitError.value = null;
  submitting.value = true;

  try {
    const res = await fetch("/api/send-inquiry", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: form.name,
        email: form.email,
        phone: form.phone,
        event_date: form.event_date,
        location: form.location,
        event_type: form.event_type,
        message: form.message,
      }),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(text || "Request failed");
    }

    submitted.value = true;
    form.name = "";
    form.email = "";
    form.phone = "+40";
    form.event_date = "";
    form.location = "";
    form.event_type = "";
    form.message = "";
  } catch {
    submitError.value =
      "Your request cannot be processed right now. Please email events@mateisax.com";
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <section class="booking">
    <HeadlineForSection
      title="Booking"
      before-text="Matei Sax"
      font-size="68px"
      line-height="96px"
      font-size-span="16px"
      line-height-span="20px"
      as="h2"
    >
      Send a booking inquiry and we’ll get back to you as soon as possible.
    </HeadlineForSection>

    <form class="booking__form" @submit.prevent="onSubmit">
      <label class="booking__field">
        <span class="booking__label">Name</span>
        <input
          v-model="form.name"
          name="name"
          type="text"
          required
          maxlength="255"
          autocomplete="name"
          placeholder="Name"
        />
      </label>

      <label class="booking__field">
        <span class="booking__label">Email</span>
        <input
          v-model="form.email"
          name="email"
          type="email"
          required
          maxlength="255"
          autocomplete="email"
          placeholder="Email"
        />
      </label>

      <label class="booking__field">
        <span class="booking__label">Phone number</span>
        <input
          v-model="form.phone"
          name="phone"
          type="tel"
          required
          autocomplete="tel"
          inputmode="tel"
          placeholder="Phone number"
        />
      </label>

      <label class="booking__field">
        <span class="booking__label">Event date</span>
        <input
          v-model="form.event_date"
          name="event_date"
          type="date"
          required
        />
      </label>

      <label class="booking__field">
        <span class="booking__label">Country, City, Location</span>
        <input
          v-model="form.location"
          name="location"
          type="text"
          required
          maxlength="255"
          autocomplete="address-level2"
          placeholder="Country, City, Location"
        />
      </label>

      <label class="booking__field">
        <span class="booking__label">Type of event</span>
        <input
          v-model="form.event_type"
          name="event_type"
          type="text"
          required
          maxlength="255"
          placeholder="Type of event"
        />
        <span class="booking__hint">
          Examples: Festival, Beach Club, Wedding, Corporate event, Private party, Night Club ...
        </span>
      </label>

      <label class="booking__field">
        <span class="booking__label">Message (optional)</span>
        <textarea
          v-model="form.message"
          name="message"
          maxlength="2000"
          rows="4"
          placeholder="Message (optional)"
        />
      </label>

      <button class="booking__submit" type="submit" :disabled="submitting">
        {{ submitting ? "Sending…" : "Send inquiry" }}
      </button>

      <p v-if="submitted" class="booking__status">
        Thanks! Your inquiry was sent. We’ll get back to you shortly.
      </p>
      <p v-if="submitError" class="booking__status booking__status--error">
        {{ submitError }}
      </p>
    </form>
  </section>
</template>

<style scoped lang="scss">
.booking {
  margin: 40px 20px;
}

.booking__form {
  max-width: 720px;
  margin: 0 auto;
  text-align: left;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.booking__field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.booking__label {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
}

.booking__hint {
  color: rgba(255, 255, 255, 0.55);
  font-size: 12px;
  line-height: 1.4;
}

.booking__form input,
.booking__form textarea {
  width: 100%;
  box-sizing: border-box;
  padding: 12px 14px;
  border: 1px solid #3a3a3a;
  border-radius: 6px;
  background: #181818;
  color: #fff;
  font: inherit;
  font-size: 16px;
}

.booking__form textarea {
  resize: vertical;
  min-height: 96px;
}

.booking__form input:focus,
.booking__form textarea:focus {
  outline: 2px solid rgba(140, 140, 140, 0.35);
  outline-offset: 1px;
}

.booking__submit {
  width: 100%;
  padding: 14px 16px;
  border: 1px solid #3a3a3a;
  border-radius: 6px;
  background: #3a3a3a;
  color: #fff;
  font: inherit;
  font-size: 16px;
  cursor: pointer;
}

.booking__submit:disabled {
  opacity: 0.65;
  cursor: wait;
}

.booking__status {
  margin: 0;
  color: rgba(255, 255, 255, 0.9);
}

.booking__status--error {
  color: #ffb4b4;
}
</style>
