(function () {
  var key = window.storageKeyForUser ? window.storageKeyForUser("dominon_kanban_projects_") : "dominon_kanban_projects_guest";
  var projects = [];
  try { projects = JSON.parse(localStorage.getItem(key) || "[]"); } catch (e) {}
  // Marca de tiempo del último guardado LOCAL, para no pisar cambios sin subir
  // con una copia de la nube más antigua al iniciar sesión.
  var localSavedAt = 0;
  // Dirty flag: si hay cambios locales no subidos, la nube no los sobrescribe.
  var cloudDirty = false;
  var cloudDirtyOwner = null;
  function currentOwner() {
    return window.auth && window.auth.currentUser ? window.auth.currentUser.uid : "guest";
  }
  function readLocalSavedAt() {
    try { return parseInt(localStorage.getItem(key + "__savedAt"), 10) || 0; } catch (e) { return 0; }
  }
  function writeLocalSavedAt(timestamp) {
    localSavedAt = timestamp;
    try { localStorage.setItem(key + "__savedAt", String(timestamp)); } catch (e) {}
  }
  localSavedAt = readLocalSavedAt();
  var root = document.getElementById("kanban-projects");
  var search = document.getElementById("kanban-search");
  var kanbanView = document.getElementById("kanban-view");
  var savedTheme = localStorage.getItem("dominon_kanban_theme") || "black";
  kanbanView.classList.add(savedTheme === "light" ? "light-theme" : "black-theme");
  function setTheme(theme) {
    kanbanView.classList.toggle("light-theme", theme === "light");
    kanbanView.classList.toggle("black-theme", theme !== "light");
    localStorage.setItem("dominon_kanban_theme", theme === "light" ? "light" : "black");
  }
  document.getElementById("kanban-theme-light").onclick = function(){setTheme("light");};
  document.getElementById("kanban-theme-dark").onclick = function(){setTheme("black");};
  var stages = [["todo","Por hacer"],["doing","En progreso"],["done","Completado"]];
  function save() {
    cloudDirty = true;
    cloudDirtyOwner = currentOwner();
    localStorage.setItem(key, JSON.stringify(projects));
    writeLocalSavedAt(Date.now());
    if (window.isPremiumPlan && window.isPremiumPlan() && window.saveKanbanCloud) {
      clearTimeout(window.kanbanCloudTimeout);
      window.kanbanCloudTimeout = setTimeout(function() { window.saveKanbanCloud(projects); }, 1000);
    } else if (window.scheduleCloudSync) {
      window.scheduleCloudSync();
    }
  }
  function backupAllowed() {
    return !!(window.canUseLocalBackup && window.canUseLocalBackup());
  }
  window.exportKanbanBackup = function () {
    if (!backupAllowed()) return window.showPlanPopup("El respaldo de Kanban no está disponible en tu plan actual.");
    save();
    var blob = new Blob([JSON.stringify({
      type: "dominon-kanban-backup",
      version: 1,
      projects: projects
    }, null, 2)], { type: "application/json;charset=utf-8" });
    var link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "dominon-kanban-backup.json";
    link.click();
    URL.revokeObjectURL(link.href);
  };
  window.importKanbanBackup = function (file) {
    if (!backupAllowed()) return window.showPlanPopup("El respaldo de Kanban no está disponible en tu plan actual.");
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function (event) {
      try {
        var data = JSON.parse(event.target.result);
        var maxProjects = window.getPlanLimits ? window.getPlanLimits().maxKanbanProjects : 4;
        if (!data || data.type !== "dominon-kanban-backup" || !Array.isArray(data.projects) || data.projects.length > maxProjects ||
          data.projects.some(function(project) {
            return !project || typeof project.name !== "string" || !Array.isArray(project.tasks);
          })) {
          throw new Error("Formato inválido");
        }
        window.setKanbanProjects(data.projects);
        window.showPlanPopup("Kanban importado.");
      } catch (error) {
        window.showPlanPopup("Archivo de Kanban inválido o fuera del límite de tu plan.");
      }
    };
    reader.readAsText(file);
  };
  window.setKanbanProjects = function (next, persist, cloudSavedAt) {
    projects = Array.isArray(next) ? next : [];
    if (typeof cloudSavedAt === "number" && isFinite(cloudSavedAt)) writeLocalSavedAt(cloudSavedAt);
    if (persist !== false) save();
    render();
  };
  window.getKanbanLocalSavedAt = function () {
    return localSavedAt;
  };
  window.initKanbanForUser = async function () {
    var owner = currentOwner();
    if (cloudDirtyOwner !== owner) {
      cloudDirty = false;
      cloudDirtyOwner = null;
    }
    key = window.storageKeyForUser ? window.storageKeyForUser("dominon_kanban_projects_") : "dominon_kanban_projects_guest";
    localSavedAt = readLocalSavedAt();
    try {
      var stored = localStorage.getItem(key);
      if (!stored && (!window.auth || !window.auth.currentUser) && localStorage.getItem("dominon_kanban_projects")) {
        stored = localStorage.getItem("dominon_kanban_projects");
        localStorage.setItem(key, stored);
      }
      projects = JSON.parse(stored || "[]");
    } catch (e) { projects = []; }
    render();
    if (window.isPremiumPlan && window.isPremiumPlan() && window.loadKanbanCloud) await window.loadKanbanCloud();
  };
  function editProject(project) {
    if (!project) {
      if (!window.isMembershipPlanReady) return window.showPlanPopup("Cargando tu plan. Inténtalo de nuevo.");
      var maxProjects = window.getPlanLimits ? window.getPlanLimits().maxKanbanProjects : 2;
      if (projects.length >= maxProjects) return window.showPlanPopup("Límite de " + maxProjects + " proyectos Kanban para tu plan.");
    }
    window.dominonDialog({ title: project ? "Editar proyecto" : "Nuevo proyecto", fields: [
      { name:"name", label:"Nombre", value:project ? project.name : "", required:true },
      { name:"description", label:"Descripción", type:"textarea", value:project ? project.description : "" },
      { name:"priority", label:"Prioridad", type:"select", value:project ? project.priority : "Media", options:[{value:"Baja",label:"Baja"},{value:"Media",label:"Media"},{value:"Alta",label:"Alta"}] }
    ]}).then(function (result) {
      if (!result) return;
      if (project) Object.assign(project, result);
      else projects.unshift({ id:Date.now(), name:result.name, description:result.description, priority:result.priority, tasks:[] });
      save(); render();
    });
  }
  function editTask(project, task) {
    window.dominonDialog({ title: task ? "Editar tarea" : "Nueva tarea", fields: [
      { name:"name", label:"Nombre", value:task ? task.name : "", required:true },
      { name:"description", label:"Descripción", type:"textarea", value:task ? task.description : "" },
      { name:"priority", label:"Prioridad", type:"select", value:task ? task.priority : "Media", options:[{value:"Baja",label:"Baja"},{value:"Media",label:"Media"},{value:"Alta",label:"Alta"}] },
      { name:"due", label:"Fecha límite", type:"date", value:task ? task.due : "" }
    ]}).then(function (result) {
      if (!result) return;
      if (task) Object.assign(task, result);
      else project.tasks.push({ id:Date.now(), ...result, stage:"todo" });
      save(); render();
    });
  }
  function render() {
    var filter = (search.value || "").toLowerCase();
    root.innerHTML = "";
    projects = projects.filter(function (project) {
      return project && typeof project === "object" && typeof project.name === "string";
    }).map(function (project) {
      return Object.assign({}, project, {
        description: typeof project.description === "string" ? project.description : "",
        priority: typeof project.priority === "string" ? project.priority : "Media",
        tasks: Array.isArray(project.tasks) ? project.tasks.filter(function (task) {
          return task && typeof task === "object" && typeof task.name === "string";
        }).map(function (task) {
          return Object.assign({}, task, {
            description: typeof task.description === "string" ? task.description : "",
            priority: typeof task.priority === "string" ? task.priority : "Media",
            stage: ["todo", "doing", "done"].indexOf(task.stage) !== -1 ? task.stage : "todo"
          });
        }) : []
      });
    });
    projects.filter(function (p) { return (p.name + " " + p.description + " " + p.tasks.map(function(t){return t.name+" "+t.description;}).join(" ")).toLowerCase().includes(filter); }).forEach(function (project) {
      var section = document.createElement("section");
      section.className = "kanban-project";
      section.innerHTML = '<header><div><h2></h2><p></p><span class="kanban-priority"></span></div><div class="project-actions"><button class="edit-project">Editar</button><button class="add-task">＋ Tarea</button><button class="delete-project" aria-label="Eliminar proyecto">×</button></div></header><div class="kanban-columns"></div>';
      section.querySelector("h2").textContent = project.name;
      section.querySelector("header p").textContent = project.description || "Sin descripción";
      section.querySelector(".kanban-priority").textContent = "Prioridad " + project.priority;
      section.querySelector(".edit-project").onclick = function(){editProject(project);};
      section.querySelector(".add-task").onclick = function(){editTask(project);};
      section.querySelector(".delete-project").onclick = function(){projects=projects.filter(function(p){return p!==project;});save();render();};
      var columns=section.querySelector(".kanban-columns");
      stages.forEach(function(stage){
        var col=document.createElement("div"); col.className="kanban-column"; col.dataset.stage=stage[0];
        col.innerHTML='<h3>'+stage[1]+' <span></span></h3><div class="kanban-cards"></div>';
        var tasks=project.tasks.filter(function(t){return t.stage===stage[0];});
        col.querySelector("h3 span").textContent=tasks.length;
        tasks.forEach(function(task){
          var card=document.createElement("article"); card.className="kanban-card"; card.draggable=true;
          card.innerHTML='<button class="task-edit" title="Editar"><i class="fa-solid fa-pen"></i></button><h4></h4><p></p><small></small>';
          card.querySelector("h4").textContent=task.name; card.querySelector("p").textContent=task.description;
          card.querySelector("small").textContent=task.priority+" · "+(task.due||"Sin fecha");
          card.querySelector(".task-edit").onclick=function(){editTask(project,task);};
          card.ondragstart=function(e){e.dataTransfer.setData("text/plain",String(task.id));};
          col.querySelector(".kanban-cards").appendChild(card);
        });
        col.ondragover=function(e){e.preventDefault();};
        col.ondrop=function(e){e.preventDefault();var id=Number(e.dataTransfer.getData("text/plain"));var task=project.tasks.find(function(t){return t.id===id;});if(task){task.stage=stage[0];save();render();}};
        columns.appendChild(col);
      });
      root.appendChild(section);
    });
  }
  document.getElementById("kanban-new-project").onclick=function(){editProject(null);};
  document.getElementById("kanban-export-btn").onclick=function(){window.exportKanbanBackup();};
  document.getElementById("kanban-import-btn").onclick=function(){
    if (!backupAllowed()) return window.showPlanPopup("El respaldo de Kanban no está disponible en tu plan actual.");
    document.getElementById("kanban-import-input").click();
  };
  document.getElementById("kanban-import-input").addEventListener("change",function(e){
    window.importKanbanBackup(e.target.files[0]);
    e.target.value="";
  });
  search.addEventListener("input",render);
  render();
  window.kanbanIsCloudDirty = function(owner) {
    return cloudDirty && cloudDirtyOwner === (owner || currentOwner());
  };
  window.kanbanClearCloudDirty = function(owner) {
    if (owner && cloudDirtyOwner !== owner) return;
    cloudDirty = false;
    cloudDirtyOwner = null;
  };
})();
