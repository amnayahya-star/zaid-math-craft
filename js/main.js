// Bootstrap Entry Point
(function () {
  window.addEventListener('DOMContentLoaded', () => {
    const CraftMath = window.CraftMath;
    CraftMath.Engine.init();
    CraftMath.Battle.init();
    CraftMath.Builder.init();
    CraftMath.UI.init();
  });
})();
