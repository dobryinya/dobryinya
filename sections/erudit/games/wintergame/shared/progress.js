// Версия формата указана в ключе localStorage. Проверяем данные до показа «Продолжить».
function inRange(value, limit) {
  return Number.isInteger(value) && value >= 0 && value < limit;
}

function uniqueIds(ids, limit) {
  return (
    Array.isArray(ids) && ids.every((id) => inRange(id, limit)) && new Set(ids).size === ids.length
  );
}

function validTeams(teams) {
  return (
    Array.isArray(teams) &&
    [0, 2].includes(teams.length) &&
    teams.every((name) => typeof name === 'string')
  );
}

function validPoints(points) {
  return (
    Array.isArray(points) &&
    points.length === 2 &&
    points.every((n) => Number.isInteger(n) && n >= 0)
  );
}
