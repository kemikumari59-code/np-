import { useEffect, useState } from "react";

function Admin() {
  const [data, setData] = useState([]);
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState("");

  const [formData, setFormData] = useState({});
  const [remark, setRemark] = useState("");

  /* ---------------- FETCH DATA ---------------- */
  useEffect(() => {
    fetch("http://localhost:5000/registrations")
      .then(res => res.json())
      .then(res => setData(res || []))
      .catch(err => console.log("Fetch error:", err));
  }, []);

  /* ---------------- STATUS UPDATE (LOCAL NOW) ---------------- */
  const updateStatus = (id, status) => {
    setData(prev =>
      prev.map(item =>
        item.id === id
          ? { ...item, application_status: status }
          : item
      )
    );
  };

  /* ---------------- STATS ---------------- */
  const total = data.length;
  const approved = data.filter(d => d.application_status === "approved").length;
  const rejected = data.filter(d => d.application_status === "rejected").length;
  const pending = data.filter(d => d.application_status === "pending").length;

  /* ---------------- SEARCH FILTER ---------------- */
  const filtered = data.filter(item =>
    item.full_name?.toLowerCase().includes(search.toLowerCase()) ||
    item.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-100 via-white to-gray-100 p-6">

      {/* HEADER */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">
         Admin Dashboard
        </h1>

        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search user/email..."
          className="border px-3 py-2 rounded-lg shadow-sm"
        />
      </div>

      {/* STATS CARDS */}
      <div className="grid grid-cols-4 gap-4 mb-6">

        <Stat title="Total" value={total} color="bg-gray-200" />
        <Stat title="Approved" value={approved} color="bg-green-200" />
        <Stat title="Rejected" value={rejected} color="bg-red-200" />
        <Stat title="Pending" value={pending} color="bg-yellow-200" />

      </div>

      {/* TABLE */}
      <div className="bg-white rounded-2xl shadow overflow-hidden">

        <table className="w-full text-sm">

          <thead className="bg-gray-100 text-gray-600">
            <tr>
              <th className="p-3 text-left">User</th>
              <th className="p-3 text-left">Photo</th>
              <th className="p-3 text-left">Email</th>
              <th className="p-3 text-left">Event</th>
              <th className="p-3 text-left">Status</th>
              <th className="p-3 text-left">Action</th>
            </tr>
          </thead>

          <tbody>
            {filtered.map(item => (
              <tr key={item.id} className="border-t hover:bg-gray-50">

                {/* USER */}
                <td className="p-3 font-medium">
                  {item.full_name}
                </td>

                {/* PHOTO */}
                <td className="p-3">
                  {item.photo_url ? (
                    <img
                      src={item.photo_url}
                      className="w-10 h-10 rounded-full object-cover border"
                    />
                  ) : (
                    <span className="text-gray-400">No Photo</span>
                  )}
                </td>

                {/* EMAIL */}
                <td className="p-3">{item.email}</td>

                {/* EVENT */}
                <td className="p-3">{item.event_name}</td>

                {/* STATUS */}
                <td className="p-3">
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    item.application_status === "approved"
                      ? "bg-green-100 text-green-700"
                      : item.application_status === "rejected"
                      ? "bg-red-100 text-red-700"
                      : "bg-yellow-100 text-yellow-700"
                  }`}>
                    {item.application_status}
                  </span>
                </td>

                {/* ACTION */}
                <td className="p-3 space-x-2">

                  <button
                    onClick={() => updateStatus(item.id, "approved")}
                    className="px-3 py-1 bg-green-500 text-white rounded"
                  >
                    Approve
                  </button>

                  <button
                    onClick={() => updateStatus(item.id, "rejected")}
                    className="px-3 py-1 bg-red-500 text-white rounded"
                  >
                    Reject
                  </button>

                  <button
                    onClick={() => {
                      setSelected(item);
                      setFormData(item.form_data || {});
                      setRemark(item.remark || "");
                    }}
                    className="px-3 py-1 bg-indigo-500 text-white rounded"
                  >
                    View
                  </button>

                </td>

              </tr>
            ))}
          </tbody>

        </table>
      </div>

      {/* MODAL (FULL DYNAMIC VIEW) */}
      {selected && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center">

          <div className="bg-white w-[700px] rounded-2xl p-6 shadow-xl">

            {/* HEADER */}
            <div className="flex justify-between border-b pb-2">
              <h2 className="font-semibold text-lg">
                👤 User Details
              </h2>

              <button onClick={() => setSelected(null)}>✖</button>
            </div>

            {/* BASIC INFO */}
            <div className="mt-3 space-y-1 text-sm">
              <p><b>Name:</b> {selected.full_name}</p>
              <p><b>Email:</b> {selected.email}</p>
              <p><b>Event:</b> {selected.event_name}</p>
              <p><b>Status:</b> {selected.application_status}</p>
            </div>

            {/* PHOTO */}
            <div className="mt-4">
              {selected.photo_url && (
                <img
                  src={selected.photo_url}
                  className="w-24 h-24 rounded-full object-cover border"
                />
              )}
            </div>

            {/* DOCUMENT */}
            <div className="mt-3">
              {selected.document_url ? (
                <a
                  href={selected.document_url}
                  target="_blank"
                  className="text-blue-600 underline"
                >
                  📄 View Document
                </a>
              ) : (
                <p className="text-gray-400">No document uploaded</p>
              )}
            </div>

            {/* DYNAMIC FORM (ANY FIELDS SUPPORT) */}
            <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
              {Object.entries(formData || {}).map(([key, value]) => (
                <div key={key} className="border p-2 rounded">
                  <p className="text-gray-500">{key}</p>
                  <p className="font-medium">{value}</p>
                </div>
              ))}
            </div>

            {/* REMARKS */}
            <textarea
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              className="w-full border p-2 mt-4 rounded"
              placeholder="Write admin remarks..."
            />

            {/* ACTION BUTTONS */}
            <div className="flex justify-end gap-2 mt-4">

              <button
                onClick={() => updateStatus(selected.id, "approved")}
                className="px-4 py-2 bg-green-500 text-white rounded"
              >
                Approve
              </button>

              <button
                onClick={() => updateStatus(selected.id, "rejected")}
                className="px-4 py-2 bg-red-500 text-white rounded"
              >
                Reject
              </button>

              <button
                className="px-4 py-2 bg-indigo-500 text-white rounded"
              >
                Save Remark
              </button>

            </div>

          </div>
        </div>
      )}

    </div>
  );
}

/* STATS CARD */
function Stat({ title, value, color }) {
  return (
    <div className={`p-4 rounded-xl shadow ${color}`}>
      <p className="text-gray-600">{title}</p>
      <h2 className="text-2xl font-bold">{value}</h2>
    </div>
  );
}

export default Admin;