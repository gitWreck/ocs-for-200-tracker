"use client";

export const dynamic = "force-dynamic";

import { useMemo, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCircleInfo, faNoteSticky } from "@fortawesome/free-solid-svg-icons";

const columns = [
  "Date",
  "Term and Semester",
  "Student Number",
  "Category",
  "Remarks",
];

function parseSheetDate(value) {
  if (!value) return 0;

  const parts = String(value).split(/[\/\s:]+/);
  const [month, day, year, hour = "00", minute = "00", second = "00"] = parts;
  const parsed = new Date(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hour),
    Number(minute),
    Number(second)
  );

  return Number.isNaN(parsed.getTime()) ? 0 : parsed.getTime();
}

function ReadableDate({ value }) {
  const timestamp = parseSheetDate(value);

  if (!timestamp) {
    return <span>{value || "No date"}</span>;
  }

  const date = new Date(timestamp);
  const formattedDate = new Intl.DateTimeFormat(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(date);

  return <time dateTime={value}>{formattedDate}</time>;
}

function RemarkBadge({ value }) {
  const remark = String(value || "").trim();
  const normalized = remark.toLowerCase();

  if (!remark) {
    return (
      <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-inset ring-amber-600/20">
        In Progress
      </span>
    );
  }

  if (
    normalized.includes("approved") ||
    normalized.includes("complied") ||
    normalized.includes("signed")
  ) {
    return (
      <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-600/20">
        {remark}
      </span>
    );
  }

  if (
    normalized.includes("resubmit") ||
    normalized.includes("revise") ||
    normalized.includes("revision")
  ) {
    return (
      <span className="inline-flex items-center rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-800 ring-1 ring-inset ring-red-600/20">
        {remark}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-800 ring-1 ring-inset ring-gray-500/20">
      {remark}
    </span>
  );
}

function CellValue({ column, entry }) {
  if (column === "Date") {
    return <ReadableDate value={entry[column]} />;
  }

  if (column === "Remarks") {
    return <RemarkBadge value={entry[column]} />;
  }

  return entry[column] || "-";
}

export default function Home() {
  const [trackerNumber, setTrackerNumber] = useState("");
  const [results, setResults] = useState([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const sortedResults = useMemo(
    () =>
      [...results].sort(
        (a, b) => parseSheetDate(b["Date"]) - parseSheetDate(a["Date"])
      ),
    [results]
  );

  const fetchStatus = async () => {
    const [studentNumber = "", firstNameCode = ""] = trackerNumber
      .trim()
      .split("-");

    if (!studentNumber || firstNameCode.length < 2) {
      setResults([]);
      setMessage("Enter a valid tracker number, for example 202512345-AN.");
      return;
    }

    setLoading(true);
    setResults([]);
    setMessage("");

    try {
      const res = await fetch(
        `/api/tracker?trackerNumber=${encodeURIComponent(trackerNumber.trim())}`
      );

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || "Unable to read tracker data.");
      }

      const matches = await res.json();

      if (!Array.isArray(matches) || matches.length === 0) {
        setMessage("No record found.");
        setResults([]);
        return;
      }

      setResults(matches);
    } catch (err) {
      console.error(err);
      setMessage("Error fetching data.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    fetchStatus();
  };

  return (
    <main className="min-h-screen bg-[linear-gradient(30deg,#04543c_50%,#ffffff_50%)] pb-12 font-sans">
      <header
        className="w-full text-white shadow-sm"
        style={{ backgroundColor: "#8d1635" }}
      >
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <h1 className="text-lg font-bold tracking-tight sm:text-xl">
            FOR 200 Tracker
          </h1>
          <img
            src="/logo.png"
            alt="UPLB CFNR OCS Logo"
            className="h-10 w-auto shrink-0"
          />
        </div>
      </header>

      <div className="mx-auto w-full max-w-5xl px-4 pt-6 sm:px-6 sm:pt-8">
        <section
          aria-label="Tracker search"
          className="mx-auto w-full max-w-2xl rounded-xl border border-gray-200/90 bg-white p-4 shadow-md sm:p-6"
        >
          <div className="flex items-start gap-3 text-gray-700">
            <FontAwesomeIcon
              icon={faCircleInfo}
              className="mt-0.5 h-5 w-5 shrink-0 text-[#04543c]"
              aria-hidden="true"
            />
            <p className="text-sm leading-relaxed sm:text-base">
              Enter your tracker number in the format{" "}
              <strong className="font-semibold text-gray-900 tabular-nums">
                202512345-AN
              </strong>{" "}
              (Student Number + first two letters of your first name), then
              click <strong className="font-semibold text-gray-900">Check Status</strong>{" "}
              to view your records. The latest record is shown first.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-stretch"
          >
            <label htmlFor="tracker-number" className="sr-only">
              Tracker Number
            </label>
            <input
              id="tracker-number"
              type="text"
              inputMode="text"
              autoComplete="off"
              placeholder="Enter Tracker Number (e.g., 202512345-AN)"
              value={trackerNumber}
              onChange={(e) => setTrackerNumber(e.target.value)}
              className="min-h-11 w-full flex-1 rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-base text-gray-900 placeholder:text-gray-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#04543c]"
            />

            <button
              type="submit"
              disabled={loading}
              className="min-h-11 w-full shrink-0 cursor-pointer rounded-lg px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#04543c] disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto sm:text-base"
              style={{ backgroundColor: "#04543c" }}
            >
              {loading ? "Checking..." : "Check Status"}
            </button>
          </form>

          {message && (
            <div
              role="status"
              aria-live="polite"
              className="mt-4 rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-800"
            >
              {message}
            </div>
          )}
        </section>

        {sortedResults.length > 0 && (
          <section
            aria-labelledby="results-heading"
            className="mt-6 overflow-hidden rounded-xl border border-gray-200/90 bg-white shadow-md sm:mt-8"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-gray-200 px-4 py-3.5 sm:px-6">
              <h2
                id="results-heading"
                className="text-base font-bold text-gray-900 sm:text-lg"
              >
                Tracking Results
              </h2>
              <p className="text-xs font-medium text-gray-600 tabular-nums sm:text-sm">
                {sortedResults.length}{" "}
                {sortedResults.length === 1 ? "record" : "records"} · Latest
                first
              </p>
            </div>

            <div
              role="note"
              className="flex items-start gap-3 border-b border-amber-200 bg-amber-50 px-4 py-3.5 text-amber-950 sm:items-center sm:px-6"
            >
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-900"
                aria-hidden="true"
              >
                <FontAwesomeIcon icon={faNoteSticky} className="h-4 w-4" />
              </span>
              <p className="text-sm leading-snug sm:text-base">
                <strong className="font-semibold">Office Pickup:</strong>{" "}
                Kindly pick up your paper at the office.
              </p>
            </div>

            <div className="divide-y divide-gray-200 md:hidden">
              {sortedResults.map((entry, idx) => (
                <article
                  key={`${entry["Date"]}-${idx}-mobile`}
                  className="px-4 py-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <CellValue column="Remarks" entry={entry} />
                    </div>
                    <span className="shrink-0 text-xs font-medium text-gray-500 tabular-nums">
                      {idx === 0 ? "Latest" : `#${idx + 1}`}
                    </span>
                  </div>

                  <dl className="mt-3 space-y-2 text-sm">
                    {columns
                      .filter((column) => column !== "Remarks")
                      .map((column) => (
                        <div
                          key={column}
                          className="grid grid-cols-[6.75rem_minmax(0,1fr)] gap-x-3"
                        >
                          <dt className="text-xs font-semibold text-gray-500">
                            {column}
                          </dt>
                          <dd
                            className={`min-w-0 break-words text-gray-900 ${
                              column === "Date" || column === "Student Number"
                                ? "tabular-nums"
                                : ""
                            }`}
                          >
                            <CellValue column={column} entry={entry} />
                          </dd>
                        </div>
                      ))}
                  </dl>
                </article>
              ))}
            </div>

            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                <thead className="border-b border-gray-200 bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-600">
                  <tr>
                    {columns.map((column) => (
                      <th key={column} scope="col" className="px-5 py-3">
                        {column === "Remarks" ? "Status / Remarks" : column}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 bg-white text-gray-900">
                  {sortedResults.map((entry, idx) => (
                    <tr
                      key={`${entry["Date"]}-${idx}`}
                      className="transition-colors hover:bg-gray-50/80"
                    >
                      {columns.map((column) => (
                        <td
                          key={column}
                          className={`px-5 py-3.5 align-top ${
                            column === "Date" || column === "Student Number"
                              ? "tabular-nums whitespace-nowrap"
                              : ""
                          }`}
                        >
                          <CellValue column={column} entry={entry} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
