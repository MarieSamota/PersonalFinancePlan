const bodyMessages = {
  "any.required": "Поле {#label} обязательно",
  "object.base": "Тело запроса должно быть JSON-объектом",
  "object.unknown": "Поле {#label} не разрешено",
  "object.missing": "Укажите хотя бы одно поле для изменения",
  "string.base": "Поле {#label} должно быть строкой",
  "string.empty": "Поле {#label} не может быть пустым",
  "string.max": "Поле {#label} не должно быть длиннее {#limit} символов",
  "string.pattern.invert.base": "Поле {#label} содержит недопустимые символы",
  "string.letter": "Поле {#label} должно содержать хотя бы одну букву",
  "number.base": "Поле {#label} должно быть числом",
  "number.positive": "Поле {#label} должно быть больше нуля",
  "number.min": "Поле {#label} не может быть меньше {#limit}",
  "number.max": "Поле {#label} не может быть больше {#limit}",
  "number.integer": "Поле {#label} должно быть целым числом",
  "number.decimals": "Поле {#label} может иметь не больше двух знаков после точки",
  "boolean.base": "Поле {#label} должно быть true или false",
  "date.format": "Поле {#label} должно быть существующей датой в формате ГГГГ-ММ-ДД",
  "date.range": "Год в поле {#label} должен отличаться от текущего не больше чем на {#years} лет",
  "month.format": "Поле {#label} должно быть месяцем в формате ГГГГ-ММ",
  "goal.saved": "Накоплено (savedAmount) не может быть больше цели (targetAmount)",
};

const queryMessages = {
  ...bodyMessages,
  "object.unknown": "Параметр {#label} не поддерживается",
  "string.empty": "Параметр {#label} не может быть пустым",
  "string.max": "Параметр {#label} не должен быть длиннее {#limit} символов",
  "string.pattern.invert.base": "Параметр {#label} содержит недопустимые символы",
  "date.range": "Год в параметре {#label} должен отличаться от текущего не больше чем на {#years} лет",
  "month.format": "Параметр {#label} должен быть месяцем в формате ГГГГ-ММ",
  "number.base": "Параметр {#label} должен быть числом",
  "number.integer": "Параметр {#label} должен быть целым числом",
  "number.min": "Параметр {#label} не может быть меньше {#limit}",
  "number.max": "Параметр {#label} не может быть больше {#limit}",
};

module.exports = { bodyMessages, queryMessages };
