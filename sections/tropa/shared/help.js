function createHelpDialog(modal) {
  function setOpen(isOpen) {
    modal.classList.toggle("is-open", isOpen);
    modal.setAttribute("aria-hidden", String(!isOpen));
    document.body.classList.toggle("modal-open", isOpen);
  }

  return {
    openHelp: () => setOpen(true),
    closeHelp: () => setOpen(false)
  };
}
