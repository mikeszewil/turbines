(() => {
  const tables = Array.from(
    document.querySelectorAll(".record-gender-content .raw-record-table"),
  );

  if (tables.length === 0) return;

  const tablists = tables.map((table, index) => {
    const tableId = `record-table-panel-${index + 1}`;
    const panel = document.createElement("div");
    panel.className = "record-gender-panel";
    panel.id = tableId;
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("tabindex", "0");

    const tablist = document.createElement("div");
    tablist.className = "nav nav-tabs record-gender-tabs";
    tablist.setAttribute("role", "tablist");
    tablist.setAttribute("aria-label", `Record category for table ${index + 1}`);

    [
      ["girls", "Girls"],
      ["boys", "Boys"],
    ].forEach(([gender, label], tabIndex) => {
      const tab = document.createElement("button");
      tab.className = `nav-link${tabIndex === 0 ? " active" : ""}`;
      tab.id = `${tableId}-${gender}-tab`;
      tab.type = "button";
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-selected", String(tabIndex === 0));
      tab.setAttribute("aria-controls", tableId);
      tab.dataset.recordGender = gender;
      tab.tabIndex = tabIndex === 0 ? 0 : -1;
      tab.textContent = label;
      tablist.appendChild(tab);
    });

    table.parentNode.insertBefore(tablist, table);
    table.parentNode.insertBefore(panel, table);
    panel.appendChild(table);
    return tablist;
  });

  function selectGender(gender) {
    tablists.forEach((tablist, index) => {
      const tabs = Array.from(tablist.querySelectorAll("[data-record-gender]"));
      tabs.forEach((tab) => {
        const isSelected = tab.dataset.recordGender === gender;
        tab.classList.toggle("active", isSelected);
        tab.setAttribute("aria-selected", String(isSelected));
        tab.tabIndex = isSelected ? 0 : -1;
      });
      tablist.nextElementSibling.setAttribute(
        "aria-labelledby",
        tabs.find((tab) => tab.dataset.recordGender === gender).id,
      );
      tables[index].dataset.recordGender = gender;
    });

    tables.forEach((table) => {
      Array.from(table.rows).forEach((row) => {
        Array.from(row.cells).forEach((cell, index) => {
          cell.hidden = gender === "girls" ? index >= 3 : index === 1 || index === 2;
        });
      });
    });
  }

  tablists.forEach((tablist) => {
    tablist.addEventListener("click", (event) => {
      const tab = event.target.closest("[data-record-gender]");
      if (tab) selectGender(tab.dataset.recordGender);
    });

    tablist.addEventListener("keydown", (event) => {
      const currentTab = event.target.closest("[data-record-gender]");
      if (!currentTab) return;

      const tabs = Array.from(tablist.querySelectorAll("[data-record-gender]"));
      let nextIndex = tabs.indexOf(currentTab);
      if (event.key === "ArrowRight") nextIndex = (nextIndex + 1) % tabs.length;
      else if (event.key === "ArrowLeft") nextIndex = (nextIndex - 1 + tabs.length) % tabs.length;
      else if (event.key === "Home") nextIndex = 0;
      else if (event.key === "End") nextIndex = tabs.length - 1;
      else return;

      event.preventDefault();
      tabs[nextIndex].focus();
      selectGender(tabs[nextIndex].dataset.recordGender);
    });
  });

  selectGender("girls");
})();
