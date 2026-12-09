document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");

  function showMessage(message, type) {
    messageDiv.textContent = message;
    messageDiv.className = type;
    messageDiv.classList.remove("hidden");

    setTimeout(() => {
      messageDiv.classList.add("hidden");
    }, 5000);
  }

  function createDetail(label, value) {
    const paragraph = document.createElement("p");
    const heading = document.createElement("strong");
    heading.textContent = `${label}: `;
    paragraph.append(heading, document.createTextNode(value));
    return paragraph;
  }

  function createActivityCard(name, details) {
    const activityCard = document.createElement("article");
    activityCard.className = "activity-card";

    const title = document.createElement("h4");
    title.textContent = name;

    const description = document.createElement("p");
    description.textContent = details.description;

    const spotsLeft = details.max_participants - details.participants.length;
    const participantsSection = document.createElement("div");
    participantsSection.className = "participants-section";

    const participantsHeading = document.createElement("h5");
    participantsHeading.textContent = "Participants";

    const participantCount = document.createElement("span");
    participantCount.className = "participant-count";
    participantCount.textContent = details.participants.length;
    participantsHeading.appendChild(participantCount);

    const participantsList = document.createElement("ul");
    participantsList.className = "participant-list";

    details.participants.forEach((email) => {
      const participant = document.createElement("li");
      participant.className = "participant";

      const participantEmail = document.createElement("span");
      participantEmail.className = "participant-email";
      participantEmail.textContent = email;

      const removeButton = document.createElement("button");
      removeButton.type = "button";
      removeButton.className = "remove-participant";
      removeButton.dataset.activity = name;
      removeButton.dataset.email = email;
      removeButton.setAttribute("aria-label", `Remove ${email} from ${name}`);
      removeButton.title = `Remove ${email}`;
      removeButton.innerHTML = `
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M4 7h16M10 11v6m4-6v6M6 7l1 14h10l1-14M9 7V4h6v3" />
        </svg>
      `;

      participant.append(participantEmail, removeButton);
      participantsList.appendChild(participant);
    });

    if (details.participants.length === 0) {
      const emptyState = document.createElement("li");
      emptyState.className = "participants-empty";
      emptyState.textContent = "No participants yet";
      participantsList.appendChild(emptyState);
    }

    participantsSection.append(participantsHeading, participantsList);
    activityCard.append(
      title,
      description,
      createDetail("Schedule", details.schedule),
      createDetail("Availability", `${spotsLeft} spots left`),
      participantsSection
    );

    return activityCard;
  }

  async function fetchActivities() {
    try {
      const response = await fetch("/activities");
      if (!response.ok) {
        throw new Error(`Request failed with status ${response.status}`);
      }
      const activities = await response.json();

      activitiesList.replaceChildren();
      activitySelect.replaceChildren(new Option("-- Select an activity --", ""));
      Object.entries(activities).forEach(([name, details]) => {
        activitiesList.appendChild(createActivityCard(name, details));

        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });
    } catch (error) {
      activitiesList.innerHTML = "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  activitiesList.addEventListener("click", async (event) => {
    const removeButton = event.target.closest(".remove-participant");
    if (!removeButton) {
      return;
    }

    const { activity, email } = removeButton.dataset;
    removeButton.disabled = true;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        { method: "DELETE" }
      );
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.detail || "Unable to remove participant");
      }

      await fetchActivities();
      showMessage(result.message, "success");
    } catch (error) {
      showMessage(error.message || "Failed to remove participant. Please try again.", "error");
      console.error("Error removing participant:", error);
      removeButton.disabled = false;
    }
  });

  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (response.ok) {
        signupForm.reset();
        await fetchActivities();
        showMessage(result.message, "success");
      } else {
        showMessage(result.detail || "An error occurred", "error");
      }
    } catch (error) {
      showMessage("Failed to sign up. Please try again.", "error");
      console.error("Error signing up:", error);
    }
  });

  // Initialize app
  fetchActivities();
});
