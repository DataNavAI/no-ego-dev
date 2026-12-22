export function modelChoices(catalog, provider) {
  const models = catalog?.[provider];
  return Array.isArray(models)
    ? models
        .filter(
          (id) =>
            typeof id === "string" &&
            /^[a-zA-Z0-9][a-zA-Z0-9._:/-]{0,199}$/.test(id),
        )
        .slice(0, 100)
    : [];
}

export function renderModelPicker(
  select,
  models,
  selected,
  {
    savedModel = selected,
    allowSavedModel = false,
    savedLabel = "current configuration",
  } = {},
) {
  const document = select.ownerDocument;
  const options = models.map((id) => {
    const option = document.createElement("option");
    option.value = id;
    option.textContent = id;
    return option;
  });
  if (savedModel && !models.includes(savedModel)) {
    const current = document.createElement("option");
    current.value = savedModel;
    current.textContent = savedModel + " (" + savedLabel + ")";
    current.disabled = !allowSavedModel;
    options.unshift(current);
  }
  if (!options.length) {
    const empty = document.createElement("option");
    empty.value = "";
    empty.textContent = "Models unavailable";
    options.push(empty);
  }
  select.replaceChildren(...options);
  select.value = selected ?? models[0] ?? "";
}
