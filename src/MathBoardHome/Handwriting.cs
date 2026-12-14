using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Threading.Tasks;
using Windows.Foundation;
using Windows.UI.Input.Inking;

namespace MathBoardHome
{
    /// <summary>
    /// Turns strokes written on the board into text with the handwriting recognisers built into
    /// Windows. Arabic needs the "Arabic handwriting" language feature, which the updater installs.
    /// </summary>
    internal static class Handwriting
    {
        /// <param name="strokes">"x,y x,y ...;x,y ..." — one group per stroke, in board pixels.</param>
        /// <param name="lang">"ar" or "en".</param>
        public static async Task<object> Recognize(string strokes, string lang)
        {
            var container = new InkStrokeContainer();
            var builder = new InkStrokeBuilder();
            int count = 0;
            foreach (string s in (strokes ?? "").Split(new[] { ';' }, StringSplitOptions.RemoveEmptyEntries))
            {
                var pts = new List<Point>();
                foreach (string p in s.Split(new[] { ' ' }, StringSplitOptions.RemoveEmptyEntries))
                {
                    string[] xy = p.Split(',');
                    if (xy.Length < 2) continue;
                    double x, y;
                    if (!double.TryParse(xy[0], NumberStyles.Float, CultureInfo.InvariantCulture, out x)) continue;
                    if (!double.TryParse(xy[1], NumberStyles.Float, CultureInfo.InvariantCulture, out y)) continue;
                    pts.Add(new Point(x, y));
                }
                if (pts.Count == 0) continue;
                if (pts.Count == 1) pts.Add(new Point(pts[0].X + 1, pts[0].Y + 1));
                container.AddStroke(builder.CreateStroke(pts));
                count++;
            }
            if (count == 0) return new { ok = false, error = "empty" };

            var rc = new InkRecognizerContainer();
            var all = rc.GetRecognizers().ToList();
            var names = all.Select(r => r.Name).ToArray();
            InkRecognizer pick = lang == "ar"
                ? all.FirstOrDefault(r => r.Name.IndexOf("Arab", StringComparison.OrdinalIgnoreCase) >= 0 || r.Name.Contains("عرب"))
                : all.FirstOrDefault(r => r.Name.IndexOf("English", StringComparison.OrdinalIgnoreCase) >= 0 && r.Name.IndexOf("US", StringComparison.Ordinal) >= 0)
                  ?? all.FirstOrDefault(r => r.Name.IndexOf("English", StringComparison.OrdinalIgnoreCase) >= 0 || r.Name.Contains("الإنجليزية"));
            if (pick == null) return new { ok = false, error = "no-recognizer", names };
            rc.SetDefaultRecognizer(pick);

            var results = await rc.RecognizeAsync(container, InkRecognitionTarget.All);
            var words = results.Select(r => r.GetTextCandidates().Take(5).ToArray()).Where(c => c.Length > 0).ToArray();
            return new { ok = true, recognizer = pick.Name, words, names };
        }
    }
}
