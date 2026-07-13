// EduRecursos - JavaScript
document.querySelectorAll('.filtros select').forEach(sel => {
  sel.addEventListener('change', () => sel.closest('form').submit());
});
