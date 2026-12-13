export class ChangelogDescriber {
  constructor(importSources, fileBase) {
    this.importSources = importSources;
    this.fileBase = fileBase || "";
  }

  getCategorizedChangesForChangelog(changelog) {
    const categorizedChanges = {
      addedIcons: [],
      deletedIcons: [],
      renamedIcons: [],
      mergedIcons: [],
      redesignedIcons: [],
      renamedAndRedesignedIcons: [],
    };
    changelog.iconChanges.forEach((iconChange) => {
      if (iconChange.oldId) {
        if (iconChange.newId) {
          if (iconChange.oldId === iconChange.newId) {
            categorizedChanges.redesignedIcons.push(iconChange);
          } else if (iconChange.by || iconChange.src) {
            categorizedChanges.renamedAndRedesignedIcons.push(iconChange);
          } else if (iconChange.edit === "merge") {
            categorizedChanges.mergedIcons.push(iconChange);
          } else {
            categorizedChanges.renamedIcons.push(iconChange);
          }
        } else {
          categorizedChanges.deletedIcons.push(iconChange);
        }
      } else {
        categorizedChanges.addedIcons.push(iconChange);
      }
    });
    return categorizedChanges;
  }

  getChangelogBodyHtml(changelog, changelogReader) {
    let html = "";
    const changes = this.getCategorizedChangesForChangelog(changelog);
    const newV = changelog.majorVersion;
    const oldV = parseInt(newV) - 1;

    if (changes.deletedIcons.length) {
      html += `<h3>Deleted icons (${changes.deletedIcons.length})</h3>`;
      html += "<ul>";
      changes.deletedIcons.forEach((iconChange) => {
        html +=
          `<li><img src="${this.fileBase}/v${oldV}/${iconChange.oldId}.svg" width="15px"/> Remove <code>${iconChange.oldId}</code>` +
          this.issueLinksForIconChange(iconChange) +
          `</li>`;
      });
      html += "</ul>";
    }
    if (changes.renamedAndRedesignedIcons.length) {
      html += `<h3>Renamed and redesigned icons (${changes.renamedAndRedesignedIcons.length})</h3>`;
      html += "<ul>";
      changes.renamedAndRedesignedIcons.forEach((iconChange) => {
        html +=
          `<li><img src="${this.fileBase}/v${oldV}/${iconChange.oldId}.svg" width="15px"/> <code>${iconChange.oldId}</code> -> <img src="${this.fileBase}/v${newV}/${iconChange.newId}.svg" width="15px"/> <a href="/#${changelogReader.latestIconIdForVersionedIconId(iconChange.newId, iconChange.v)}"><code>${iconChange.newId}</code></a>` +
          this.provenanceInfoForIconChange(iconChange) +
          this.issueLinksForIconChange(iconChange) +
          `</li>`;
      });
      html += "</ul>";
    }
    if (changes.renamedIcons.length) {
      html += `<h3>Renamed icons (${changes.renamedIcons.length})</h3>`;
      html += "<ul>";
      changes.renamedIcons.forEach((iconChange) => {
        html +=
          `<li><img src="${this.fileBase}/v${newV}/${iconChange.newId}.svg" width="15px"/> <code>${iconChange.oldId}</code> -> <a href="/#${changelogReader.latestIconIdForVersionedIconId(iconChange.newId, iconChange.v)}"><code>${iconChange.newId}</code></a>` +
          this.issueLinksForIconChange(iconChange) +
          `</li>`;
      });
      html += "</ul>";
    }
    if (changes.mergedIcons.length) {
      html += `<h3>Merged icons (${changes.mergedIcons.length})</h3>`;
      html += "<ul>";
      changes.mergedIcons.forEach((iconChange) => {
        html +=
          `<li><img src="${this.fileBase}/v${oldV}/${iconChange.oldId}.svg" width="15px"/> <code>${iconChange.oldId}</code> -> <img src="${this.fileBase}/v${newV}/${iconChange.newId}.svg" width="15px"/> <a href="/#${changelogReader.latestIconIdForVersionedIconId(iconChange.newId, iconChange.v)}"><code>${iconChange.newId}</code></a>` +
          this.issueLinksForIconChange(iconChange) +
          `</li>`;
      });
      html += "</ul>";
    }
    if (changes.redesignedIcons.length) {
      html += `<h3>Redesigned icons (${changes.redesignedIcons.length})</h3>`;
      html += "<ul>";
      changes.redesignedIcons.forEach((iconChange) => {
        html +=
          `<li><img src="${this.fileBase}/v${oldV}/${iconChange.oldId}.svg" width="15px"/> -> <img src="${this.fileBase}/v${newV}/${iconChange.newId}.svg" width="15px"/> <a href="/#${changelogReader.latestIconIdForVersionedIconId(iconChange.newId, iconChange.v)}"><code>${iconChange.newId}</code></a>` +
          this.provenanceInfoForIconChange(iconChange) +
          this.issueLinksForIconChange(iconChange) +
          `</li>`;
      });
      html += "</ul>";
    }
    if (changes.addedIcons.length) {
      html += `<h3>Added icons (${changes.addedIcons.length})</h3>`;
      html += "<ul>";
      changes.addedIcons.forEach((iconChange) => {
        html +=
          `<li><img src="${this.fileBase}/v${newV}/${iconChange.newId}.svg" width="15px"/> Add <a href="/#${changelogReader.latestIconIdForVersionedIconId(iconChange.newId, iconChange.v)}"><code>${iconChange.newId}</code></a>` +
          this.provenanceInfoForIconChange(iconChange) +
          this.issueLinksForIconChange(iconChange) +
          `</li>`;
      });
      html += "</ul>";
    }

    return html;
  }

  provenanceInfoForIconChange(iconChange) {
    let str = "";
    if (iconChange.srcBy) str += " by " + byList(iconChange.srcBy);
    if (iconChange.src && iconChange.importBy) {
      const srcs = stringArray(iconChange.src);
      str +=
        " from " +
        srcs
          .map((src) => {
            const importSource = this.importSources.find(
              (source) => source.id === src,
            );
            if (importSource) {
              return `<a href="${importSource.repo.slice(0, -4)}">${importSource.name}</a>`;
            }
            return `<a href="${src}">source</a>`;
          })
          .join(", ");
      str += " imported by " + byList(iconChange.importBy);
      if (iconChange.by) {
        if (iconChange.by.toString() === iconChange.importBy.toString()) {
          str += " with edits";
        } else {
          str += " with edits by " + byList(iconChange.by);
        }
      }
    } else if (iconChange.by) {
      str += " by " + byList(iconChange.by);
    }
    return str;
  }

  issueLinksForIconChange(iconChange, targetBlank) {
    if (!iconChange.issue && !iconChange.pr) return "";

    const issues = (iconChange.pr ? stringArray(iconChange.pr) : []).concat(
      iconChange.issue ? stringArray(iconChange.issue) : [],
    );
    return (
      " (" +
      issues
        .map(
          (issue) =>
            `<a ${targetBlank ? 'target="blank"' : ""} href="https://github.com/waysidemapping/pinhead/issues/${issue}">#${issue}</a>`,
        )
        .join(", ") +
      ")"
    );
  }

  getHistoryHtmlForIconChange(iconChange, changelogReader) {
    if (!iconChange.newId) return "";

    let str = "<tr>";
    str += `<td><b title="${iconChange.date}">v${iconChange.v}</b></td>`;
    str += `<td><img src="${this.fileBase}/v${iconChange.v}/${iconChange.newId}.svg" width="15px"/></td>`;
    str += "<td>";

    const inlineNewId = `<span class="inline-icon-id">${iconChange.newId}</span>`;
    if (iconChange.oldId) {
      if (iconChange.newId) {
        if (iconChange.oldId === iconChange.newId) {
          str += "Redesigned";
        } else if (iconChange.by || iconChange.src) {
          str += `Renamed ${inlineNewId} and redesigned`;
        } else if (iconChange.edit === "merge") {
          str += `Merged into ${inlineNewId}`;
        } else {
          str += `Renamed ${inlineNewId}`;
        }
      } else {
        str += "Deleted";
      }
    } else {
      str += `${inlineNewId}`;
    }

    if (iconChange.src) {
      str += " imported";
      if (iconChange.importBy) str += " by " + byList(iconChange.importBy);
      if (iconChange.by) {
        if (iconChange.by.toString() === iconChange.importBy.toString()) {
          str += " with edits";
        } else {
          str += " with edits by " + byList(iconChange.by);
        }
      }
    } else {
      if (iconChange.by) str += " by " + byList(iconChange.by);
    }

    str += this.issueLinksForIconChange(iconChange, true);

    if (iconChange.inspo) {
      str += `<br/><table>`;
      for (const inspo of stringArray(iconChange.inspo)) {
        str += "<tr>";
        if (inspo.startsWith("http")) {
          str += `<td><img src="${inspo}" width="15px"/></td>`;
          str += `<td>Based on <a target="_blank" href="${inspo}" title="${inspo}">external source</a></td>`;
        } else {
          str += `<td><img src="${this.fileBase}/v${iconChange.v}/${inspo}.svg" width="15px"/></td>`;
          str += `<td>Based on <a href="#${changelogReader.latestIconIdForVersionedIconId(inspo, iconChange.v)}" class="inline-icon-id">${inspo}</a></td>`;
        }
        str += `</tr>`;
      }
      str += `</table>`;
    }

    if (iconChange.src) {
      str += `<br/><table>`;
      for (const src of stringArray(iconChange.src)) {
        if (src.startsWith("http")) {
          str += "<tr>";
          str += `<td><img src="${src}" width="15px"/></td>`;
          str += `<td>From <a target="_blank" href="${src}" title="${src}">external source</a></td>`;
          str += `</tr>`;
        } else {
          const importSource = this.importSources.find(
            (source) => source.id === src,
          );
          const srcIds = stringArray(iconChange[src]);
          for (const srcId of srcIds) {
            const imgSrc = `${this.fileBase}/srcicons/${src}/${srcId}${importSource.filenameSuffix || ""}.svg`;
            const srcIconLink = `${importSource.repo.slice(0, -4)}/tree/${importSource.commit || importSource.branch || "main"}/${importSource.iconDir ? importSource.iconDir + "/" : ""}/${srcId}${importSource.filenameSuffix || ""}.svg`;
            let labelHtml = `<a target="_blank" href="${srcIconLink}" style="line-break: anywhere;">${srcId}</a>`;
            if (iconChange.srcBy)
              labelHtml += " by " + byList(iconChange.srcBy);
            labelHtml += ` from <a target="_blank" href="${importSource.repo.slice(0, -4)}">${importSource.name}</a>`;
            str += "<tr>";
            str += `<td><img src="${imgSrc}" width="15px"/></td>`;
            str += `<td>${labelHtml}</td>`;
            str += `</tr>`;
          }
        }
      }
      str += `</table>`;
    }

    str += "</td></tr>";
    return str;
  }
}

function byList(bys) {
  return stringArray(bys)
    .map(
      (by) =>
        `<a target="_blank" href="https://github.com/${by.slice(1)}">${by}</a>`,
    )
    .join(", ");
}

function stringArray(value) {
  return typeof value === "string" ? [value] : [...value];
}
