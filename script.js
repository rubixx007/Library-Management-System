const FINE_PER_DAY = 2, LOAN_DAYS = 14, KEY = "libraryData";
const seed = {
  books: [
    { id: 1, title: "Eloquent JavaScript", author: "Marijn Haverbeke", category: "Programming", copies: 3 },
    { id: 2, title: "A Brief History of Time", author: "Stephen Hawking", category: "Science", copies: 2 },
    { id: 3, title: "Wings of Fire", author: "A. P. J. Abdul Kalam", category: "History", copies: 4 },
    { id: 4, title: "Malgudi Days", author: "R. K. Narayan", category: "Fiction", copies: 2 }
  ],
  members: [{ id: 1, name: "Demo Member", phone: "9000000000" }],
  issues: []
};
let db;
try { db = JSON.parse(localStorage.getItem(KEY)) || seed; } catch { db = seed; }

const $ = id => document.getElementById(id);
const nextId = list => list.reduce((max, x) => Math.max(max, x.id), 0) + 1;
const available = book => book.copies - db.issues.filter(i => i.bookId === book.id).length;
const fineFor = due => Math.max(0, Math.floor((Date.now() - new Date(due)) / 86400000)) * FINE_PER_DAY;
const say = text => { $("msg").textContent = text; };

function row(values, label, action) {
  const tr = document.createElement("tr");
  values.forEach(v => { const td = document.createElement("td"); td.textContent = v; tr.appendChild(td); });
  if (label) {
    const td = document.createElement("td"), button = document.createElement("button");
    button.textContent = label;
    button.addEventListener("click", action);
    td.appendChild(button);
    tr.appendChild(td);
  }
  return tr;
}

function renderBooks() {
  const key = $("search").value.trim().toLowerCase(), cat = $("filter").value;
  const list = db.books.filter(b =>
    (b.title + " " + b.author).toLowerCase().includes(key) && (!cat || b.category === cat));
  $("bookRows").replaceChildren(...list.map(b =>
    row([b.title, b.author, b.category, `${available(b)} / ${b.copies}`], "Delete", () => deleteBook(b.id))));
}

function render() {
  renderBooks();
  $("memberRows").replaceChildren(...db.members.map(m => row([m.id, m.name, m.phone])));
  $("issueRows").replaceChildren(...db.issues.map(i =>
    row([db.books.find(b => b.id === i.bookId).title, db.members.find(m => m.id === i.memberId).name,
      new Date(i.issued).toLocaleDateString("en-IN"), new Date(i.due).toLocaleDateString("en-IN"),
      "₹" + fineFor(i.due)], "Return", () => returnBook(i.id))));
  $("iBook").replaceChildren(new Option("Select book", ""),
    ...db.books.filter(b => available(b) > 0).map(b => new Option(b.title, b.id)));
  $("iMember").replaceChildren(new Option("Select member", ""),
    ...db.members.map(m => new Option(m.name, m.id)));
  $("sBooks").textContent = db.books.length;
  $("sAvail").textContent = db.books.reduce((sum, b) => sum + available(b), 0);
  $("sMembers").textContent = db.members.length;
  $("sIssued").textContent = db.issues.length;
}

function save(message) {
  try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { message += " (not saved in this browser)"; }
  render();
  say(message);
}

function deleteBook(id) {
  if (db.issues.some(i => i.bookId === id)) return say("Return all copies before deleting this book.");
  db.books = db.books.filter(b => b.id !== id);
  save("Book deleted.");
}

function returnBook(id) {
  const issue = db.issues.find(i => i.id === id);
  const fine = fineFor(issue.due);
  db.issues = db.issues.filter(i => i.id !== id);
  save(`Book returned. Fine: ₹${fine}`);
}

$("bookForm").addEventListener("submit", e => {
  e.preventDefault();
  const title = $("title").value.trim(), author = $("author").value.trim();
  if (!title || !author) return say("Enter a title and an author.");
  db.books.push({ id: nextId(db.books), title, author, category: $("category").value, copies: Number($("copies").value) });
  e.target.reset();
  save("Book added.");
});

$("memberForm").addEventListener("submit", e => {
  e.preventDefault();
  const name = $("mName").value.trim();
  if (!name) return say("Enter the member name.");
  db.members.push({ id: nextId(db.members), name, phone: $("mPhone").value });
  e.target.reset();
  save("Member added.");
});

$("issueForm").addEventListener("submit", e => {
  e.preventDefault();
  const due = new Date();
  due.setDate(due.getDate() + LOAN_DAYS);
  db.issues.push({ id: nextId(db.issues), bookId: Number($("iBook").value), memberId: Number($("iMember").value),
    issued: new Date().toISOString(), due: due.toISOString() });
  save("Book issued.");
});

$("search").addEventListener("input", renderBooks);
$("filter").addEventListener("change", renderBooks);
document.querySelectorAll("nav button").forEach(btn => btn.addEventListener("click", () => {
  document.querySelectorAll("nav button, .page").forEach(el => el.classList.remove("active"));
  btn.classList.add("active");
  $(btn.dataset.page).classList.add("active");
  say("");
}));
render();
