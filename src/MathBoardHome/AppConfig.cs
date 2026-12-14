using System;
using System.Collections;
using System.Collections.Generic;
using System.IO;
using System.Text;
using System.Web.Script.Serialization;

namespace MathBoardHome
{
    /// <summary>
    /// Reads config.json (next to the exe). The file is kept as a loose dictionary so the
    /// web page receives everything it contains and new fields need no code change here.
    /// </summary>
    internal sealed class AppConfig
    {
        public static readonly JavaScriptSerializer Json = new JavaScriptSerializer { MaxJsonLength = int.MaxValue, RecursionLimit = 64 };

        public Dictionary<string, object> Root { get; private set; } = new Dictionary<string, object>();
        public string LoadError { get; private set; }

        public static string FilePath => Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "config.json");

        public static AppConfig Load()
        {
            var cfg = new AppConfig();
            try
            {
                string text = File.ReadAllText(FilePath, Encoding.UTF8);
                if (Json.DeserializeObject(text) is Dictionary<string, object> root) cfg.Root = root;
                else cfg.LoadError = "config.json must contain a JSON object.";
            }
            catch (Exception ex)
            {
                cfg.LoadError = ex.Message;
                Log.Write("Could not read config.json", ex);
            }
            if (cfg.LoadError == null) cfg.MergeNewApps();
            return cfg;
        }

        /// <summary>
        /// config.json on the board is the school's own copy and updates never replace it, so a
        /// button added in a newer release would never appear. defaults.json ships with every
        /// release; any button there marked "since" a release newer than the school's
        /// "configVersion" and missing from config.json is added in memory, in its place.
        /// A button the supervisor wants gone is hidden with "hidden": true rather than deleted.
        /// </summary>
        private void MergeNewApps()
        {
            try
            {
                string path = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "defaults.json");
                if (!File.Exists(path)) return;
                if (!(Json.DeserializeObject(File.ReadAllText(path, Encoding.UTF8)) is Dictionary<string, object> defaults)) return;
                // the JSON reader returns lists as object[]: work on copies and store the result back
                if (!(defaults.TryGetValue("apps", out object da) && da is IEnumerable defList)) return;
                if (!(Root.TryGetValue("apps", out object ua) && ua is IEnumerable userList)) return;
                var defApps = new List<object>();
                foreach (object o in defList) defApps.Add(o);
                var userApps = new List<object>();
                foreach (object o in userList) userApps.Add(o);
                int before = userApps.Count;

                int userVersion = Root.TryGetValue("configVersion", out object cv) && cv is int v ? v : 0;
                var userIds = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                foreach (object o in userApps) if (o is Dictionary<string, object> d) userIds.Add(Str(d, "id"));

                for (int i = 0; i < defApps.Count; i++)
                {
                    if (!(defApps[i] is Dictionary<string, object> app)) continue;
                    string id = Str(app, "id");
                    int since = app.TryGetValue("since", out object sv) && sv is int n ? n : 0;
                    if (since <= userVersion || userIds.Contains(id)) continue;

                    // place it before the next default button the school still has
                    int at = userApps.Count;
                    for (int j = i + 1; j < defApps.Count && at == userApps.Count; j++)
                    {
                        string nextId = defApps[j] is Dictionary<string, object> nd ? Str(nd, "id") : "";
                        for (int k = 0; k < userApps.Count; k++)
                            if (userApps[k] is Dictionary<string, object> ud && string.Equals(Str(ud, "id"), nextId, StringComparison.OrdinalIgnoreCase)) { at = k; break; }
                    }
                    userApps.Insert(at, app);
                    userIds.Add(id);
                    Log.Write("Added new button from update: " + id);
                }
                if (userApps.Count != before) Root["apps"] = userApps.ToArray();
            }
            catch (Exception ex)
            {
                Log.Write("Could not merge new buttons", ex);
            }
        }

        public string GetString(string key, string fallback = "") =>
            Root.TryGetValue(key, out object v) && v != null ? Convert.ToString(v) : fallback;

        public bool GetBool(string key, bool fallback) =>
            Root.TryGetValue(key, out object v) && v is bool b ? b : fallback;

        /// <summary>The settings sent to the web page (the supervisor PIN is never sent).</summary>
        public Dictionary<string, object> ForWeb()
        {
            var copy = new Dictionary<string, object>(Root);
            copy.Remove("adminPin");
            return copy;
        }

        /// <summary>Finds an app or a group item by its "id", searching nested "items" lists too.</summary>
        public Dictionary<string, object> FindItem(string id)
        {
            return Root.TryGetValue("apps", out object apps) ? Find(apps as IEnumerable, id) : null;
        }

        private static Dictionary<string, object> Find(IEnumerable list, string id)
        {
            if (list == null || string.IsNullOrEmpty(id)) return null;
            foreach (object o in list)
            {
                if (!(o is Dictionary<string, object> item)) continue;
                if (item.TryGetValue("id", out object v) && string.Equals(Convert.ToString(v), id, StringComparison.OrdinalIgnoreCase))
                    return item;
                if (item.TryGetValue("items", out object children))
                {
                    var hit = Find(children as IEnumerable, id);
                    if (hit != null) return hit;
                }
            }
            return null;
        }

        public static string Str(Dictionary<string, object> d, string key) =>
            d != null && d.TryGetValue(key, out object v) && v != null ? Convert.ToString(v) : "";
    }
}
