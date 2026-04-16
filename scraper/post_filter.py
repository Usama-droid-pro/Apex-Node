from typing import List
from models import RedditPost
import re

class PostFilter:
    def __init__(self):
        # Basic keyword filtering to detect complainers or software recommendations
        self.complaint_keywords = [
            r'\bsucks\b', r'\bterrible\b', r'\bworst\b', r'\bannoying\b',
            r'\bexpensive\b', r'\bbroken\b', r'\bcant find\b', r'\bcan\'t find\b',
            r'\blooking for\b', r'\bany alternatives\b', r'\balternative to\b',
            r'\bhate\b', r'\btired of\b', r'\btoo hard to\b', r'\bbetter way to\b',
            r'\bsoftware\b', r'\bapp\b', r'\btool\b'
        ]
        
    def filter_posts(self, posts: List[RedditPost]) -> List[RedditPost]:
        filtered = []
        for post in posts:
            score = self._evaluate_post(post)
            if score > 0:
                filtered.append(post)
        return filtered
        
    def _evaluate_post(self, post: RedditPost) -> int:
        score = 0
        text = (post.title + " " + post.content).lower()
        
        for keyword in self.complaint_keywords:
            if re.search(keyword, text):
                score += 1
                
        # Give points or ignore short posts
        if score > 0 and len(post.content) > 20:
            score += 1
            
        return score
