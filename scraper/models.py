from pydantic import BaseModel
from typing import Optional

class RedditPost(BaseModel):
    id: str
    title: str
    content: str
    url: str
    subreddit: str
    created_utc: float
    score: int
    num_comments: int
    author: str
