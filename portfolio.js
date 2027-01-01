(() => {
  "use strict";

  const root = document.documentElement;
  const language = document.querySelector("#language");
  const loops = document.querySelector(".loops");
  const stages = document.querySelector("#stages");
  const next = document.querySelector("#next");
  const branch = document.querySelector("#branch");
  const description = document.querySelector('meta[name="description"]');
  const chineseDescription = description.content;
  const englishDescription = "Ruilin Wang, University of Chinese Academy of Sciences. AI agents for science, scientific computing and language model post-training.";

  const paths = {
    main: [
      {
        zh: ["问题", "什么结果能检验这个想法？", "说明算法要回答的问题，给出精度要求和可用的计算预算。", "任务定义、输入范围、参考解法。", "若现有指标无法区分候选方法，就补充检验条件。"],
        en: ["Question", "What would test this idea?", "Specify the target, accuracy requirements and computation budget.", "Task definition, input range and reference method.", "Refine the criteria if they cannot distinguish competing methods."],
        branch: ["theory", 0, "查找定理", "Find a theorem"]
      },
      {
        zh: ["定理前提", "这条定理适用于当前问题吗？", "把任务条件与定理的假设逐条比较，标出尚未证实的前提。", "原始文献、定理陈述和证明依赖。", "缺少前提时，尝试补证或改用条件更弱的结论。"],
        en: ["Premises", "Does the theorem apply?", "Compare the task with each assumption and mark unverified premises.", "Original source, theorem statement and proof dependencies.", "Prove a missing premise or seek a result with weaker requirements."],
        branch: ["theory", 1, "检查前提", "Check premises"]
      },
      {
        zh: ["推导", "理论怎样改变算法？", "推导新的表示，明确理论已经确定的量和程序还需求解的量。", "推导步骤、保留的性质和误差界。", "若简化后的信息不足以恢复答案，就重新选择表示。"],
        en: ["Derivation", "How does theory change the algorithm?", "Derive a representation and isolate the work left for the program.", "Derivation, preserved properties and error bounds.", "Change the representation if it discards information needed to recover the answer."],
        branch: ["theory", 2, "核查推导", "Check proof"]
      },
      {
        zh: ["可执行代码", "如何检验推导出的假设？", "把计算规则写成可运行的程序，加入对照方法和独立检查。", "代码版本、输入、参数和测试条件。", "若程序违反已证明的性质，就定位并修改相应实现。"],
        en: ["Code", "How can we test the hypothesis?", "Turn the derived rule into executable code with a baseline and independent checks.", "Code version, inputs, parameters and test conditions.", "Fix the implementation if it violates a proven property."],
        branch: ["method", 0, "比较实现", "Compare methods"]
      },
      {
        zh: ["实验反馈", "哪里与预期不符？", "在相同输入下比较答案、误差和计算成本，找出能复现差异的输入。", "失败样本、误差曲线和分项耗时。", "实现出错时改进代码。反例推翻假设时重新推导。"],
        en: ["Feedback", "What differs from the prediction?", "Compare answers, errors and costs on the same inputs. Isolate a reproducible difference.", "Failing inputs, error curves and timing by operation.", "Fix code defects locally. Revisit a claim when a counterexample refutes it."],
        branch: ["method", 2, "复查实现", "Check code"]
      },
      {
        zh: ["修订", "反馈提出了什么新命题？", "从反例找出缺失的条件，或从重复计算中提出可复用的条件。", "反例、原假设、新命题和推导依据。", "重新证明新命题，用修订后的算法复查原反例和新输入。"],
        en: ["Revision", "What new claim follows?", "Identify a missing condition or ask when repeated work can be reused.", "Counterexample, original assumptions and proposed claim.", "Prove the new claim and test the revised algorithm on the original failure and fresh inputs."],
        branch: ["theory", 0, "重新推导", "Revisit theory"]
      }
    ],
    theory: [
      {
        zh: ["检索定理", "缺少哪条数学关系？", "沿理论图谱检索能支持当前变换的定理，区分引用关系和证明依赖。", "来源、定理原文、依赖的引理。", "若只有相关文献，继续追溯到可用的定理陈述。"],
        en: ["Search", "Which relation is missing?", "Search for theorems supporting the transformation. Separate citations from proof dependencies.", "Source, theorem statement and supporting lemmas.", "Follow relevant citations until a usable statement is found."],
        branch: ["main", 0, "重审问题", "Review goal"]
      },
      {
        zh: ["核对前提", "每项条件都成立吗？", "把一般定理中的对象对应到当前任务，逐条核验前提。", "变量定义、适用范围和各项证明。", "遇到不成立的前提，就缩小适用范围或重新检索。"],
        en: ["Premises", "Do all assumptions hold?", "Match the objects in the theorem to the task and check each premise.", "Variable definitions, scope and proofs of individual premises.", "Narrow the scope or search again when an assumption fails."],
        branch: ["theory", 0, "重新检索", "Search again"]
      },
      {
        zh: ["验证推导", "变换之后还能回答原问题吗？", "对约化检查如何恢复原解，对近似推导误差界，对松弛检查上下界。", "恢复公式、误差估计或界的证明。", "若有一步缺少依据，就把这一步作为新的检索目标。"],
        en: ["Proof", "Does the transformation suffice?", "Check recovery after reduction, error after approximation or bounds after relaxation.", "Recovery formula, error estimate or proof of a bound.", "Use any unsupported step as the target of a fresh search."],
        branch: ["main", 3, "进入代码验证", "Test in code"]
      }
    ],
    method: [
      {
        zh: ["选择路线", "哪些量还需要求解？", "根据剩余的计算任务选择数值算法、学习方法或两者的组合。", "计算规则、输入规模和精度要求。", "若成本过高，比较能保留同一数学性质的其他路线。"],
        en: ["Design", "What remains to be solved?", "Choose a numerical, learned or hybrid method for the remaining work.", "Derived rule, input size and accuracy requirements.", "If cost is high, compare alternatives that preserve the same properties."],
        branch: ["main", 2, "回查推导", "Review rule"]
      },
      {
        zh: ["实现算法", "代码实现了推导的规则吗？", "编写程序和独立检查，逐项比较中间结果与理论预期。", "程序版本、测试输入和中间结果。", "发现差异时定位第一处不一致，修改后重复同一测试。"],
        en: ["Implement", "Does the code follow the rule?", "Implement the method and check intermediate values against theory.", "Program version, test inputs and intermediate outputs.", "Find the first mismatch, correct it and repeat the same test."],
        branch: ["method", 0, "更换路线", "Redesign"]
      },
      {
        zh: ["独立验证", "改动解决了原来的问题吗？", "在相同预算下比较新旧方法，用新输入复查精度与成本。", "参考答案、误差、耗时和资源用量。", "重复开销促使我们研究复用条件。反例则带回理论循环。"],
        en: ["Validate", "Did the change work?", "Compare methods at equal budgets and check accuracy and cost on fresh inputs.", "Reference answers, errors, runtime and resource use.", "Repeated work motivates reuse conditions. Counterexamples trigger a theoretical review."],
        branch: ["main", 5, "修订假设", "Revise claim"]
      }
    ]
  };

  let current = "main";
  let index = 0;
  const locale = () => root.lang === "en" ? "en" : "zh";
  const number = value => String(value).padStart(2, "0");

  function render() {
    const path = paths[current];
    const step = path[index];
    const lang = locale();
    const [, action, purpose, evidence, revision] = step[lang];
    for (const control of loops.children) {
      control.setAttribute("aria-pressed", control.dataset.loop === current);
    }
    while (stages.childElementCount > path.length) stages.lastElementChild.remove();
    path.forEach((item, i) => {
      if (!stages.children[i]) {
        const button = document.createElement("button");
        button.type = "button";
        button.setAttribute("aria-controls", "record");
        button.addEventListener("click", () => select(current, i));
        stages.append(button);
      }
      const button = stages.children[i];
      button.textContent = item[lang][0];
      button.setAttribute("aria-pressed", i === index);
    });
    document.querySelector("#position").textContent = number(index + 1) + " / " + number(path.length);
    document.querySelector("#action").textContent = action;
    document.querySelector("#purpose").textContent = purpose;
    document.querySelector("#evidence").textContent = evidence;
    document.querySelector("#revision").textContent = revision;
    branch.textContent = step.branch[lang === "en" ? 3 : 2];
    const forward = (index + 1) % path.length;
    next.textContent = path[forward][lang][0] + (forward === 0 ? " ↺" : " →");
  }

  function select(loop, stage) {
    current = loop;
    index = stage;
    render();
  }

  function setLanguage(english) {
    root.lang = english ? "en" : "zh-CN";
    language.textContent = english ? "中文" : "English";
    language.setAttribute("aria-label", english ? "切换至中文" : "Switch to English");
    document.title = english ? "Ruilin Wang · Research" : "王瑞麟 · Ruilin Wang";
    description.content = english ? englishDescription : chineseDescription;
    render();
  }

  language.addEventListener("click", () => setLanguage(root.lang !== "en"));
  for (const control of loops.children) {
    control.addEventListener("click", () => select(control.dataset.loop, 0));
  }
  next.addEventListener("click", () => select(current, (index + 1) % paths[current].length));
  branch.addEventListener("click", () => {
    const [loop, stage] = paths[current][index].branch;
    select(loop, stage);
  });
  setLanguage(new URLSearchParams(location.search).get("lang") === "en");
  for (const panel of document.querySelectorAll("#trace [hidden]")) panel.hidden = false;
  language.hidden = false;
})();
