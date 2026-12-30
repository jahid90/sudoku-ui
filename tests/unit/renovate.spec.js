import fs from "fs";
import path from "path";

const repoRoot = path.resolve(__dirname, "../..");
const renovateConfig = JSON.parse(
  fs.readFileSync(path.join(repoRoot, "renovate.json"), "utf8")
);
const packageJson = JSON.parse(
  fs.readFileSync(path.join(repoRoot, "package.json"), "utf8")
);

function matchesPattern(pkgName, pattern) {
  if (pattern.startsWith("/") && pattern.endsWith("/")) {
    return new RegExp(pattern.slice(1, -1)).test(pkgName);
  }
  return pkgName === pattern;
}

function matchesPackageNames(pkgName, patterns) {
  const positives = [];
  const negatives = [];
  patterns.forEach(pattern => {
    if (pattern.startsWith("!")) {
      negatives.push(pattern.slice(1));
    } else {
      positives.push(pattern);
    }
  });

  if (negatives.some(pattern => matchesPattern(pkgName, pattern))) {
    return false;
  }
  if (positives.length === 0) {
    return true;
  }
  return positives.some(pattern => matchesPattern(pkgName, pattern));
}

function groupsForPackage(pkgName) {
  return renovateConfig.packageRules
    .filter(
      rule =>
        rule.groupName &&
        Array.isArray(rule.matchPackageNames) &&
        matchesPackageNames(pkgName, rule.matchPackageNames)
    )
    .map(rule => rule.groupName);
}

describe("renovate.json configuration", () => {
  it("uses the official schema and migrates from config:base to config:recommended", () => {
    expect(renovateConfig.$schema).toBe(
      "https://docs.renovatebot.com/renovate-schema.json"
    );
    expect(renovateConfig.extends).toContain("config:recommended");
    expect(renovateConfig.extends).not.toContain("config:base");
  });

  it("avoids deprecated or removed packageRule matcher keys", () => {
    const deprecatedKeys = [
      "matchPackagePatterns",
      "matchPackagePrefixes",
      "packagePatterns",
      "excludePackageNames",
      "excludePackagePatterns"
    ];
    renovateConfig.packageRules.forEach(rule => {
      deprecatedKeys.forEach(key => {
        expect(Object.prototype.hasOwnProperty.call(rule, key)).toBe(false);
      });
    });
  });

  it("preserves non-0.x minor/patch automerge without automerging majors", () => {
    const automergeRules = renovateConfig.packageRules.filter(
      rule => rule.automerge === true
    );
    expect(automergeRules).toHaveLength(1);
    expect(automergeRules[0].matchUpdateTypes).toEqual(["minor", "patch"]);
    expect(automergeRules[0].matchCurrentVersion).toBe("!/^0/");
    automergeRules.forEach(rule => {
      expect(rule.matchUpdateTypes).not.toContain("major");
    });
  });

  it("defines npm datasource, groupName, and groupSlug on every grouped rule", () => {
    const groupRules = renovateConfig.packageRules.filter(
      rule => rule.groupName
    );
    expect(groupRules).toHaveLength(3);
    groupRules.forEach(rule => {
      expect(rule.matchDatasources).toEqual(["npm"]);
      expect(typeof rule.groupName).toBe("string");
      expect(rule.groupName.length).toBeGreaterThan(0);
      expect(typeof rule.groupSlug).toBe("string");
      expect(rule.groupSlug.length).toBeGreaterThan(0);
    });
  });

  it("groups coupled Vue, ESLint, and Jest/Babel packages without overlap", () => {
    const expectedGroups = {
      "Vue ecosystem": [
        "vue",
        "vue-template-compiler",
        "vue-router",
        "vuex",
        "bootstrap-vue",
        "@vue/test-utils",
        "@vue/babel-preset-app",
        "@vue/cli-service",
        "@vue/cli-plugin-babel",
        "@vue/cli-plugin-eslint",
        "@vue/cli-plugin-unit-jest",
        "@vue/compiler-sfc"
      ],
      "ESLint ecosystem": [
        "eslint",
        "eslint-plugin-vue",
        "@vue/eslint-config-prettier",
        "babel-eslint",
        "@babel/eslint-parser",
        "@eslint/js",
        "prettier"
      ],
      "Jest and Babel ecosystem": [
        "babel-core",
        "babel-jest",
        "jest",
        "jest-transform-stub",
        "jest-serializer-vue",
        "jest-watch-typeahead",
        "vue-jest",
        "@vue/vue2-jest",
        "@vue/vue3-jest",
        "@babel/core",
        "@babel/preset-env"
      ]
    };

    Object.keys(expectedGroups).forEach(groupName => {
      expectedGroups[groupName].forEach(pkgName => {
        expect(groupsForPackage(pkgName)).toEqual([groupName]);
      });
    });
  });

  it("keeps all package.json dependencies conflict-free across groups", () => {
    const allDeps = Object.keys(packageJson.dependencies).concat(
      Object.keys(packageJson.devDependencies)
    );
    allDeps.forEach(pkgName => {
      expect(groupsForPackage(pkgName).length).toBeLessThanOrEqual(1);
    });

    ["axios", "bootstrap", "core-js", "node-sass", "sass-loader"].forEach(
      pkgName => {
        expect(groupsForPackage(pkgName)).toEqual([]);
      }
    );
  });
});
