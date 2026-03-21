# AURA — API Integration Test
# Owner: Member C

import sys
import os
import unittest
from unittest.mock import patch
import io

# Add backend directory to module path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app import app

class TestMLPipelineAPI(unittest.TestCase):
    
    def setUp(self):
        # Configure Flask for testing
        app.config["TESTING"] = True
        self.client = app.test_client()

    @patch("app.extract_text")
    def test_analyze_endpoint(self, mock_extract_text):
        """
        Test the end-to-end flow of the /analyze endpoint.
        Verifies that skills are extracted, gaps are scored,
        and roadmap_matches are successfully populated from the vector index.
        """
        # Mock the resume parsing to return a clean tech profile
        mock_extract_text.return_value = "Experienced Python developer with strong Docker and SQL skills."
        
        # This is the JD we are providing
        jd_text = "Looking for a seasoned Data Engineer with expertise in Python, Apache Spark, Docker containerization, and Kafka."
        
        # Build multipart form data
        data = {
            "resume_file": (io.BytesIO(b"dummy pdf content"), "resume.pdf"),
            "jd_text": jd_text
        }
        
        print("\n--- Sending request to /analyze ---")
        response = self.client.post(
            "/analyze",
            data=data,
            headers={"Authorization": "Bearer mock_token_123"},
            content_type="multipart/form-data"
        )
        
        # Assertions
        self.assertEqual(response.status_code, 200, "API should return 200 OK")
        
        result = response.get_json()
        
        # 1. Verify text extraction & extractor.py
        self.assertIn("Python", result["user_skills"])
        self.assertIn("Docker", result["user_skills"])
        self.assertIn("SQL", result["user_skills"])
        
        self.assertIn("Python", result["jd_skills"])
        self.assertIn("Docker", result["jd_skills"])
        self.assertIn("Apache Spark", result["jd_skills"])
        self.assertIn("Kafka", result["jd_skills"])
        
        # 2. Verify gap scoring
        # Since the user lacks Spark and Kafka, there should be gaps.
        gaps = result["gaps"]
        self.assertTrue(len(gaps) > 0, "Should have identified missing skills as gaps")
        
        # 3. Verify ML Roadmap vector-indexing enrichment with Deep Metadata!
        roadmap_matches = result.get("roadmap_matches", [])
        self.assertEqual(len(roadmap_matches), len(result["jd_skills"]))
        
        print("\n[ML Pipeline Results] Deep Knowledge Objects:")
        for match in roadmap_matches:
            if match["matched_skill"]:
                print(f"  JD '{match['query']}' -> Matched: '{match['matched_skill']}'")
                print(f"    - Category: {match['category']}")
                print(f"    - Description: {match.get('description', '')[:100]}...")
                res = match.get('resources', {})
                print(f"    - Resources: {len(res.get('articles', []))} Articles, {len(res.get('videos', []))} Videos")
                
                # Check that our similarity engine returned a valid positive score
                self.assertGreaterEqual(match["similarity_score"], 0.0)
                # Verify description exists for high-confidence matches (if expected)
                if match["similarity_score"] > 0.8:
                    self.assertTrue(len(match.get("description", "")) > 0 or match["matched_skill"].lower() in match["query"].lower())

        # 4. Verify match score is calculated
        self.assertIn("match_score", result)
        self.assertIn("pathway", result)
        
        # Check if the pathway 'why' field contains the description
        if result["pathway"]:
            why_text = result["pathway"][0].get("why", "")
            print(f"\n[Pathway Reasoning Sample]: {why_text[:150]}...")
        print(f"\nFinal Match Score: {result['match_score']}%")
        print("Test Passed \u2705")

if __name__ == "__main__":
    unittest.main(verbosity=2)
