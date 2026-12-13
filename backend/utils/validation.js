function isNonEmptyString(value) {
    return typeof value === "string" && value.trim().length > 0;
}

function isValidPrice(value) {
    return Number.isFinite(value) && value >= 0;
}

function isValidDate(value) {
    return Number.isFinite(Date.parse(value));
}

function isPositiveInteger(value) {
    return Number.isInteger(value) && value > 0;
}

module.exports = {
    isNonEmptyString,
    isValidPrice,
    isValidDate,
    isPositiveInteger
};