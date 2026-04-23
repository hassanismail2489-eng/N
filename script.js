const EPSILON = 1e-12;

const expressionContext = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  exp: Math.exp,
  sqrt: Math.sqrt,
  abs: Math.abs,
  log: Math.log,
  pow: Math.pow,
  PI: Math.PI,
  E: Math.E
};

const rootMethodConfig = {
  bisection: {
    label: "Bisection",
    fields: [
      { id: "equation", label: "f(x)", type: "text", required: true, placeholder: "4*x^3 - 6*x^2 + 7*x - 2.3" },
      { id: "xl", label: "xl", type: "number", required: true, placeholder: "0" },
      { id: "xu", label: "xu", type: "number", required: true, placeholder: "1" }
    ]
  },
  falsePosition: {
    label: "False Position",
    fields: [
      { id: "equation", label: "f(x)", type: "text", required: true, placeholder: "4*x^3 - 6*x^2 + 7*x - 2.3" },
      { id: "xl", label: "xl", type: "number", required: true, placeholder: "0" },
      { id: "xu", label: "xu", type: "number", required: true, placeholder: "1" }
    ]
  },
  newton: {
    label: "Newton",
    fields: [
      { id: "equation", label: "f(x)", type: "text", required: true, placeholder: "-0.9*x^2 + 1.7*x + 2.5" },
      { id: "derivative", label: "f'(x) (optional)", type: "text", required: false, placeholder: "-1.8*x + 1.7" },
      { id: "x0", label: "x0", type: "number", required: true, placeholder: "5" }
    ]
  },
  fixedPoint: {
    label: "Simple Fixed Point",
    fields: [
      { id: "gEquation", label: "g(x)", type: "text", required: true, placeholder: "sqrt(1.8*x + 2.5)" },
      { id: "x0", label: "x0", type: "number", required: true, placeholder: "5" }
    ]
  },
  secant: {
    label: "Secant",
    fields: [
      { id: "equation", label: "f(x)", type: "text", required: true, placeholder: "2*x^3 - 11.7*x^2 + 17.7*x - 5" },
      { id: "xMinus1", label: "x(-1)", type: "number", required: true, placeholder: "3" },
      { id: "x0", label: "x0", type: "number", required: true, placeholder: "4" }
    ]
  }
};

const rootForm = document.getElementById("root-form");
const rootMethodSelect = document.getElementById("root-method");
const rootDynamicFields = document.getElementById("root-dynamic-fields");
const rootAlert = document.getElementById("root-alert");
const rootResult = document.getElementById("root-result");
const rootExampleBtn = document.getElementById("root-example-btn");

const tabButtons = document.querySelectorAll(".tab-btn");

const linearForm = document.getElementById("linear-form");
const linearMethodSelect = document.getElementById("linear-method");
const matrixContainer = document.getElementById("matrix-container");
const linearAlert = document.getElementById("linear-alert");
const linearResult = document.getElementById("linear-result");
const linearExampleBtn = document.getElementById("linear-example-btn");

init();

function init() {
  initTabs();
  renderRootFields(rootMethodSelect.value);
  renderMatrixInputs();

  rootMethodSelect.addEventListener("change", () => {
    renderRootFields(rootMethodSelect.value);
    clearAlert(rootAlert);
  });

  rootForm.addEventListener("submit", (event) => {
    event.preventDefault();
    solveRootMethod();
  });

  rootExampleBtn.addEventListener("click", () => {
    loadRootExample(rootMethodSelect.value);
    showAlert(rootAlert, "Example loaded.", "info");
  });

  linearForm.addEventListener("submit", (event) => {
    event.preventDefault();
    solveLinearMethod();
  });

  linearExampleBtn.addEventListener("click", () => {
    loadLinearExample();
    showAlert(linearAlert, "Example matrix loaded.", "info");
  });
}

function initTabs() {
  tabButtons.forEach((button) => {
    button.addEventListener("click", () => {
      tabButtons.forEach((item) => item.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach((panel) => panel.classList.remove("active"));

      button.classList.add("active");
      const targetId = button.dataset.target;
      const panel = document.getElementById(targetId);
      if (panel) {
        panel.classList.add("active");
      }
    });
  });
}

function renderRootFields(methodId) {
  const config = rootMethodConfig[methodId];
  if (!config) {
    rootDynamicFields.innerHTML = "";
    return;
  }

  rootDynamicFields.innerHTML = config.fields
    .map((field) => {
      const required = field.required !== false ? "required" : "";
      const step = field.type === "number" ? 'step="any"' : "";

      return `
        <div class="field">
          <label for="${field.id}">${field.label}</label>
          <input
            id="${field.id}"
            type="${field.type}"
            placeholder="${field.placeholder || ""}"
            ${required}
            ${step}
          >
        </div>
      `;
    })
    .join("");
}

function solveRootMethod() {
  clearAlert(rootAlert);

  try {
    const methodId = rootMethodSelect.value;
    const tolerance = parseStrictNumber(document.getElementById("tolerance").value, "Error (%)");

    if (tolerance <= 0) {
      throw new Error("Error (%) must be greater than zero.");
    }

    const inputs = collectRootInputs(methodId);
    const result = runRootMethod(methodId, inputs, tolerance);
    renderRootResult(rootMethodConfig[methodId].label, result);

    if (result.statusText) {
      showAlert(rootAlert, result.statusText, "info");
    } else {
      showAlert(rootAlert, "Method converged.", "success");
    }
  } catch (error) {
    rootResult.innerHTML = `
      <h3>Result</h3>
      <p>${escapeHtml(error.message)}</p>
    `;
    showAlert(rootAlert, error.message, "error");
  }
}

function collectRootInputs(methodId) {
  const config = rootMethodConfig[methodId];
  const data = {};

  config.fields.forEach((field) => {
    const element = document.getElementById(field.id);
    if (!element) {
      return;
    }

    if (field.type === "number") {
      data[field.id] = parseStrictNumber(element.value, field.label);
      return;
    }

    const value = element.value.trim();
    if (field.required !== false && value.length === 0) {
      throw new Error(`${field.label} is required.`);
    }
    data[field.id] = value;
  });

  return data;
}

function runRootMethod(methodId, inputs, tolerance) {
  if (methodId === "bisection") {
    const f = compileExpression(inputs.equation);
    return bisectionMethod(f, inputs.xl, inputs.xu, tolerance);
  }

  if (methodId === "falsePosition") {
    const f = compileExpression(inputs.equation);
    return falsePositionMethod(f, inputs.xl, inputs.xu, tolerance);
  }

  if (methodId === "newton") {
    const f = compileExpression(inputs.equation);
    const derivative = inputs.derivative
      ? compileExpression(inputs.derivative)
      : (x) => numericalDerivative(f, x);
    return newtonMethod(f, derivative, inputs.x0);
  }

  if (methodId === "fixedPoint") {
    const g = compileExpression(inputs.gEquation);
    return fixedPointMethod(g, inputs.x0, tolerance);
  }

  if (methodId === "secant") {
    const f = compileExpression(inputs.equation);
    return secantMethod(f, inputs.xMinus1, inputs.x0, tolerance);
  }

  throw new Error("Unsupported root method.");
}

function bisectionMethod(f, xlInitial, xuInitial, epsPercent) {
  let xl = xlInitial;
  let xu = xuInitial;
  let xrOld = 0;
  const rows = [];

  const fxlStart = f(xl);
  const fxuStart = f(xu);
  if (fxlStart * fxuStart > 0) {
    throw new Error("For Bisection, f(xl) and f(xu) must have opposite signs.");
  }

  let iter = 0;
  while (true) {
    const fxl = f(xl);
    const fxu = f(xu);
    const xr = (xl + xu) / 2;
    const fxr = f(xr);
    const error = iter === 0 ? null : relativeErrorPercent(xr, xrOld);

    rows.push({
      Iteration: iter + 1,
      xl,
      "f(xl)": fxl,
      xu,
      "f(xu)": fxu,
      xr,
      "f(xr)": fxr,
      "ea%": error
    });

    if (iter !== 0 && error <= epsPercent) {
      return { root: xr, iterations: rows, converged: true };
    }

    if (fxl * fxr < 0) {
      xu = xr;
    } else if (fxl * fxr > 0) {
      xl = xr;
    } else {
      return { root: xr, iterations: rows, converged: true };
    }

    xrOld = xr;
    iter += 1;
  }
}

function falsePositionMethod(f, xlInitial, xuInitial, epsPercent) {
  let xl = xlInitial;
  let xu = xuInitial;
  let xrOld = 0;
  const rows = [];

  const fxlStart = f(xl);
  const fxuStart = f(xu);
  if (fxlStart * fxuStart > 0) {
    throw new Error("For False Position, f(xl) and f(xu) must have opposite signs.");
  }

  let iter = 0;
  while (true) {
    const fxl = f(xl);
    const fxu = f(xu);
    const denominator = fxl - fxu;
    if (Math.abs(denominator) < EPSILON) {
      throw new Error("Division by zero in False Position.");
    }

    const xr = xu - (fxu * (xl - xu)) / denominator;
    const fxr = f(xr);
    const error = iter === 0 ? null : relativeErrorPercent(xr, xrOld);

    rows.push({
      Iteration: iter + 1,
      xl,
      "f(xl)": fxl,
      xu,
      "f(xu)": fxu,
      xr,
      "f(xr)": fxr,
      "ea%": error
    });

    if (iter !== 0 && error <= epsPercent) {
      return { root: xr, iterations: rows, converged: true };
    }

    if (fxl * fxr < 0) {
      xu = xr;
    } else if (fxl * fxr > 0) {
      xl = xr;
    } else {
      return { root: xr, iterations: rows, converged: true };
    }

    xrOld = xr;
    iter += 1;
  }
}

function newtonMethod(f, derivative, x0Initial) {
  const maxIterations = 4;
  let xi = x0Initial;
  const rows = [];

  for (let iter = 0; iter < maxIterations; iter += 1) {
    const fxi = f(xi);
    const dfxi = derivative(xi);

    if (!Number.isFinite(dfxi) || Math.abs(dfxi) < EPSILON) {
      throw new Error("Derivative is zero or invalid in Newton method.");
    }

    const xiPlus1 = xi - fxi / dfxi;
    const error = iter === 0 ? null : relativeErrorPercent(xiPlus1, xi);

    rows.push({
      Iteration: iter + 1,
      xi,
      "f(xi)": fxi,
      "f'(xi)": dfxi,
      "xi+1": xiPlus1,
      "ea%": error
    });
    xi = xiPlus1;
  }

  return { root: xi, iterations: rows, converged: true, statusText: "Newton finished after 4 iterations." };
}

function fixedPointMethod(g, x0Initial, epsPercent) {
  let xi = x0Initial;
  const rows = [];

  let iter = 0;
  while (true) {
    const xiPlus1 = g(xi);
    if (!Number.isFinite(xiPlus1)) {
      throw new Error("Invalid value in Fixed Point method.");
    }

    const error = iter === 0 ? null : relativeErrorPercent(xiPlus1, xi);
    rows.push({
      Iteration: iter + 1,
      xi,
      "xi+1": xiPlus1,
      "ea%": error
    });

    if (iter !== 0 && error <= epsPercent) {
      return { root: xiPlus1, iterations: rows, converged: true };
    }

    xi = xiPlus1;
    iter += 1;
  }
}

function secantMethod(f, xMinus1Initial, x0Initial, epsPercent) {
  let xMinus1 = xMinus1Initial;
  let x0 = x0Initial;
  const rows = [];

  let iter = 0;
  while (true) {
    const fxMinus1 = f(xMinus1);
    const fx0 = f(x0);
    const denominator = fxMinus1 - fx0;
    if (Math.abs(denominator) < EPSILON) {
      throw new Error("Division by zero in Secant method.");
    }

    const x1 = x0 - (fx0 * (xMinus1 - x0)) / denominator;
    const error = iter === 0 ? null : relativeErrorPercent(x0, xMinus1);

    rows.push({
      Iteration: iter + 1,
      "x(i-1)": xMinus1,
      "x(i)": x0,
      "f(x(i))": fx0,
      "x(i+1)": x1,
      "ea%": error
    });

    if (iter !== 0 && error <= epsPercent) {
      return { root: x0, iterations: rows, converged: true };
    }

    xMinus1 = x0;
    x0 = x1;
    iter += 1;
  }
}

function renderRootResult(methodName, result) {
  const summary = `
    <div class="summary">
      <div class="summary-box">
        <span>Method</span>
        <strong>${escapeHtml(methodName)}</strong>
      </div>
      <div class="summary-box">
        <span>Root</span>
        <strong>${formatNumber(result.root)}</strong>
      </div>
      <div class="summary-box">
        <span>Status</span>
        <strong>${escapeHtml(result.statusText || (result.converged ? "Converged" : "Stopped"))}</strong>
      </div>
    </div>
  `;

  rootResult.innerHTML = `
    <h3>Result</h3>
    ${summary}
    ${buildTable(result.iterations)}
  `;
}

function renderMatrixInputs() {
  let html = '<table class="matrix-table"><tbody>';

  for (let i = 0; i < 3; i += 1) {
    html += "<tr>";
    for (let j = 0; j < 3; j += 1) {
      html += `
        <td>
          <input
            type="number"
            step="any"
            data-cell="a-${i}-${j}"
            aria-label="A${i + 1}${j + 1}"
          >
        </td>
      `;
    }
    html += '<td class="matrix-sep">|</td>';
    html += `
      <td>
        <input
          type="number"
          step="any"
          data-cell="b-${i}"
          aria-label="b${i + 1}"
        >
      </td>
    `;
    html += "</tr>";
  }

  html += "</tbody></table>";
  matrixContainer.innerHTML = html;
}

function solveLinearMethod() {
  clearAlert(linearAlert);

  try {
    const { A, b } = readLinearInputs();
    const methodId = linearMethodSelect.value;
    let result;

    if (methodId === "gaussian") {
      result = gaussianElimination3(A, b);
      renderLinearResult("Gaussian Elimination", result);
    } else if (methodId === "lu") {
      result = luDecomposition3(A, b);
      renderLinearResult("LU Decomposition", result);
    } else if (methodId === "cramer") {
      result = cramersRule3(A, b);
      renderLinearResult("Cramer's Rule", result);
    } else {
      throw new Error("Unsupported linear method.");
    }

    showAlert(linearAlert, "Method solved successfully.", "success");
  } catch (error) {
    linearResult.innerHTML = `
      <h3>Result</h3>
      <p>${escapeHtml(error.message)}</p>
    `;
    showAlert(linearAlert, error.message, "error");
  }
}

function readLinearInputs() {
  const A = [];
  const b = [];

  for (let i = 0; i < 3; i += 1) {
    const row = [];
    for (let j = 0; j < 3; j += 1) {
      const input = document.querySelector(`[data-cell="a-${i}-${j}"]`);
      if (!input) {
        throw new Error("Matrix input missing.");
      }
      row.push(parseStrictNumber(input.value, `A(${i + 1},${j + 1})`));
    }
    A.push(row);

    const rhsInput = document.querySelector(`[data-cell="b-${i}"]`);
    if (!rhsInput) {
      throw new Error("Vector input missing.");
    }
    b.push(parseStrictNumber(rhsInput.value, `b(${i + 1})`));
  }

  return { A, b };
}

function gaussianElimination3(A, b) {
  const elimination = eliminateUpper3(A, b);
  const aug = elimination.augmented;

  if (Math.abs(aug[2][2]) < EPSILON) {
    throw new Error("Cannot solve system: zero pivot.");
  }

  const x3 = aug[2][3] / aug[2][2];
  const x2 = (aug[1][3] - aug[1][2] * x3) / aug[1][1];
  const x1 = (aug[0][3] - (aug[0][1] * x2 + aug[0][2] * x3)) / aug[0][0];

  return {
    solution: [x1, x2, x3],
    steps: elimination.steps,
    multipliers: elimination.multipliers
  };
}

function luDecomposition3(A, b) {
  const elimination = eliminateUpper3(A, b);
  const U = elimination.augmented.map((row) => row.slice(0, 3));
  const { m21, m31, m32 } = elimination.multipliers;

  const L = [
    [1, 0, 0],
    [m21, 1, 0],
    [m31, m32, 1]
  ];

  const c1 = b[0] / L[0][0];
  const c2 = (b[1] - L[1][0] * c1) / L[1][1];
  const c3 = (b[2] - (L[2][0] * c1 + L[2][1] * c2)) / L[2][2];
  const c = [c1, c2, c3];

  if (Math.abs(U[2][2]) < EPSILON) {
    throw new Error("Cannot solve system: zero pivot in U.");
  }

  const x3 = c[2] / U[2][2];
  const x2 = (c[1] - U[1][2] * x3) / U[1][1];
  const x1 = (c[0] - (U[0][1] * x2 + U[0][2] * x3)) / U[0][0];

  return {
    solution: [x1, x2, x3],
    L,
    U,
    c,
    steps: elimination.steps,
    multipliers: elimination.multipliers
  };
}

function cramersRule3(A, b) {
  const detA = determinant3(A);
  if (Math.abs(detA) < EPSILON) {
    throw new Error("det(A) is zero. Cramer's Rule cannot be applied.");
  }

  const detA1Matrix = replaceColumn(A, b, 0);
  const detA2Matrix = replaceColumn(A, b, 1);
  const detA3Matrix = replaceColumn(A, b, 2);

  const detA1 = determinant3(detA1Matrix);
  const detA2 = determinant3(detA2Matrix);
  const detA3 = determinant3(detA3Matrix);

  return {
    solution: [detA1 / detA, detA2 / detA, detA3 / detA],
    detA,
    determinants: [detA1, detA2, detA3],
    matrices: [detA1Matrix, detA2Matrix, detA3Matrix]
  };
}

function eliminateUpper3(A, b) {
  const augmented = [
    [A[0][0], A[0][1], A[0][2], b[0]],
    [A[1][0], A[1][1], A[1][2], b[1]],
    [A[2][0], A[2][1], A[2][2], b[2]]
  ];

  if (Math.abs(augmented[0][0]) < EPSILON) {
    throw new Error("First pivot is zero. Please use different inputs.");
  }

  const steps = [];
  steps.push({ label: "Initial matrix", matrix: cloneMatrix(augmented) });

  const m21 = augmented[1][0] / augmented[0][0];
  const m31 = augmented[2][0] / augmented[0][0];

  for (let j = 0; j < 4; j += 1) {
    augmented[1][j] = augmented[1][j] - m21 * augmented[0][j];
    augmented[2][j] = augmented[2][j] - m31 * augmented[0][j];
  }
  steps.push({
    label: `R2 = R2 - (${formatNumber(m21)})R1, R3 = R3 - (${formatNumber(m31)})R1`,
    matrix: cloneMatrix(augmented)
  });

  if (Math.abs(augmented[1][1]) < EPSILON) {
    throw new Error("Second pivot is zero. Cannot continue elimination.");
  }

  const m32 = augmented[2][1] / augmented[1][1];
  for (let j = 0; j < 4; j += 1) {
    augmented[2][j] = augmented[2][j] - m32 * augmented[1][j];
  }
  steps.push({
    label: `R3 = R3 - (${formatNumber(m32)})R2`,
    matrix: cloneMatrix(augmented)
  });

  return {
    augmented,
    steps,
    multipliers: { m21, m31, m32 }
  };
}

function renderLinearResult(methodName, result) {
  const solutionHtml = `
    <div class="summary">
      <div class="summary-box"><span>x1</span><strong>${formatNumber(result.solution[0])}</strong></div>
      <div class="summary-box"><span>x2</span><strong>${formatNumber(result.solution[1])}</strong></div>
      <div class="summary-box"><span>x3</span><strong>${formatNumber(result.solution[2])}</strong></div>
    </div>
  `;

  let details = "";

  if (result.multipliers) {
    details += `
      <div class="step-box">
        <p><strong>m21</strong> = ${formatNumber(result.multipliers.m21)}</p>
        <p><strong>m31</strong> = ${formatNumber(result.multipliers.m31)}</p>
        <p><strong>m32</strong> = ${formatNumber(result.multipliers.m32)}</p>
      </div>
    `;
  }

  if (result.L && result.U) {
    details += `
      <div class="step-box">
        <p><strong>L Matrix</strong></p>
        ${matrixToHtml(result.L)}
        <p><strong>U Matrix</strong></p>
        ${matrixToHtml(result.U)}
        <p><strong>c Vector</strong> = [${result.c.map((v) => formatNumber(v)).join(", ")}]</p>
      </div>
    `;
  }

  if (result.detA !== undefined) {
    details += `
      <div class="step-box">
        <p><strong>det(A)</strong> = ${formatNumber(result.detA)}</p>
        <p><strong>det(A1)</strong> = ${formatNumber(result.determinants[0])}</p>
        <p><strong>det(A2)</strong> = ${formatNumber(result.determinants[1])}</p>
        <p><strong>det(A3)</strong> = ${formatNumber(result.determinants[2])}</p>
      </div>
    `;
  }

  if (result.steps && result.steps.length > 0) {
    details += result.steps
      .map((step, index) => {
        return `
          <div class="step-box">
            <p><strong>Step ${index + 1}:</strong> ${escapeHtml(step.label)}</p>
            ${matrixToHtml(step.matrix)}
          </div>
        `;
      })
      .join("");
  }

  linearResult.innerHTML = `
    <h3>${escapeHtml(methodName)} Result</h3>
    ${solutionHtml}
    ${details}
  `;
}

function buildTable(rows) {
  if (!rows || rows.length === 0) {
    return "<p>No iterations found.</p>";
  }

  const headers = Object.keys(rows[0]);
  const headHtml = headers.map((header) => `<th>${escapeHtml(header)}</th>`).join("");
  const bodyHtml = rows
    .map((row) => {
      const columns = headers
        .map((header) => `<td>${formatCellValue(row[header])}</td>`)
        .join("");
      return `<tr>${columns}</tr>`;
    })
    .join("");

  return `
    <div class="table-wrap">
      <table>
        <thead>
          <tr>${headHtml}</tr>
        </thead>
        <tbody>
          ${bodyHtml}
        </tbody>
      </table>
    </div>
  `;
}

function matrixToHtml(matrix) {
  const rows = matrix
    .map((row) => `<tr>${row.map((value) => `<td>${formatNumber(value)}</td>`).join("")}</tr>`)
    .join("");

  return `
    <div class="table-wrap">
      <table>
        <tbody>
          ${rows}
        </tbody>
      </table>
    </div>
  `;
}

function loadRootExample(methodId) {
  if (methodId === "bisection") {
    setInputValue("equation", "4*x^3 - 6*x^2 + 7*x - 2.3");
    setInputValue("xl", 0);
    setInputValue("xu", 1);
    setInputValue("tolerance", 1);
    return;
  }

  if (methodId === "falsePosition") {
    setInputValue("equation", "4*x^3 - 6*x^2 + 7*x - 2.3");
    setInputValue("xl", 0);
    setInputValue("xu", 1);
    setInputValue("tolerance", 0.2);
    return;
  }

  if (methodId === "newton") {
    setInputValue("equation", "-0.9*x^2 + 1.7*x + 2.5");
    setInputValue("derivative", "-1.8*x + 1.7");
    setInputValue("x0", 5);
    setInputValue("tolerance", 0.7);
    return;
  }

  if (methodId === "fixedPoint") {
    setInputValue("gEquation", "sqrt(1.8*x + 2.5)");
    setInputValue("x0", 5);
    setInputValue("tolerance", 0.2);
    return;
  }

  if (methodId === "secant") {
    setInputValue("equation", "2*x^3 - 11.7*x^2 + 17.7*x - 5");
    setInputValue("xMinus1", 3);
    setInputValue("x0", 4);
    setInputValue("tolerance", 0.7);
  }
}

function loadLinearExample() {
  const sample = [
    [2, 1, -1, 8],
    [-3, -1, 2, -11],
    [-2, 1, 2, -3]
  ];

  for (let i = 0; i < 3; i += 1) {
    for (let j = 0; j < 3; j += 1) {
      const input = document.querySelector(`[data-cell="a-${i}-${j}"]`);
      if (input) {
        input.value = String(sample[i][j]);
      }
    }
    const rhsInput = document.querySelector(`[data-cell="b-${i}"]`);
    if (rhsInput) {
      rhsInput.value = String(sample[i][3]);
    }
  }
}

function replaceColumn(matrix, columnValues, columnIndex) {
  const clone = cloneMatrix(matrix);
  for (let i = 0; i < 3; i += 1) {
    clone[i][columnIndex] = columnValues[i];
  }
  return clone;
}

function determinant3(matrix) {
  const a = matrix[0][0];
  const b = matrix[0][1];
  const c = matrix[0][2];
  const d = matrix[1][0];
  const e = matrix[1][1];
  const f = matrix[1][2];
  const g = matrix[2][0];
  const h = matrix[2][1];
  const i = matrix[2][2];

  return a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
}

function compileExpression(expression) {
  const raw = String(expression || "").trim();
  if (!raw) {
    throw new Error("Equation is required.");
  }

  if (!/^[0-9A-Za-z_+\-*/^().,\s]*$/.test(raw)) {
    throw new Error("Equation contains unsupported characters.");
  }

  const normalized = raw.replace(/\^/g, "**").replace(/\bX\b/g, "x");
  const keys = Object.keys(expressionContext);
  const values = keys.map((key) => expressionContext[key]);

  let evaluator;
  try {
    evaluator = new Function("x", ...keys, `return (${normalized});`);
  } catch (_error) {
    throw new Error("Invalid equation syntax.");
  }

  return (x) => {
    const result = evaluator(x, ...values);
    if (!Number.isFinite(result)) {
      throw new Error("Equation returned a non-finite value.");
    }
    return result;
  };
}

function numericalDerivative(f, x) {
  const h = 1e-6;
  return (f(x + h) - f(x - h)) / (2 * h);
}

function relativeErrorPercent(newValue, oldValue) {
  if (Math.abs(newValue) < EPSILON) {
    return Math.abs(newValue - oldValue) * 100;
  }
  return Math.abs((newValue - oldValue) / newValue) * 100;
}

function parseStrictNumber(value, label) {
  const text = String(value).trim();
  if (!text) {
    throw new Error(`${label} is required.`);
  }

  const number = Number(text);
  if (!Number.isFinite(number)) {
    throw new Error(`${label} must be a valid number.`);
  }
  return number;
}

function formatCellValue(value) {
  if (value === null || value === undefined) {
    return "-";
  }
  if (typeof value === "number") {
    return formatNumber(value);
  }
  return escapeHtml(String(value));
}

function formatNumber(value) {
  if (!Number.isFinite(value)) {
    return "-";
  }
  if (Math.abs(value) < EPSILON) {
    return "0";
  }
  if (Math.abs(value) >= 1e6 || Math.abs(value) < 1e-4) {
    return value.toExponential(4);
  }
  return value.toFixed(6).replace(/\.?0+$/, "");
}

function cloneMatrix(matrix) {
  return matrix.map((row) => [...row]);
}

function setInputValue(id, value) {
  const input = document.getElementById(id);
  if (input) {
    input.value = String(value);
  }
}

function showAlert(element, message, type) {
  element.textContent = message;
  element.className = `alert ${type}`;
}

function clearAlert(element) {
  element.textContent = "";
  element.className = "alert";
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
