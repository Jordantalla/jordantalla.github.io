/* Version en pages fixes : envoie le formulaire de contact au service externe sans quitter la page. */
(function () {
  "use strict";

  var form = document.querySelector("[data-contact-form]");
  if (!form || !window.fetch) return;
  var status = document.getElementById("contact-status");
  var button = form.querySelector("button[type=submit]");

  function show(kind, text) {
    status.className = "alert alert--" + kind;
    status.textContent = text;
    status.hidden = false;
    status.scrollIntoView({ block: "center" });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var data = new FormData(form);
    // Le message reçu indique le motif en clair plutôt que son code.
    var reason = form.querySelector("input[name=reason]:checked");
    if (reason) data.set("reason", reason.parentNode.textContent.trim());
    button.disabled = true;
    fetch(form.action, { method: "POST", body: data, headers: { Accept: "application/json" } })
      .then(function (r) {
        if (!r.ok) throw new Error(String(r.status));
        form.reset();
        show("success", "Merci, votre message a bien été envoyé. Je vous réponds dans les meilleurs délais.");
      })
      .catch(function () {
        show("error", "Le message n'a pas pu être envoyé. Merci de réessayer plus tard.");
      })
      .then(function () { button.disabled = false; });
  });
})();
