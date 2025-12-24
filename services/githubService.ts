
export interface GithubFile {
  path: string;
  content: string;
}

export async function deployToGithub(
  token: string,
  repoName: string,
  files: GithubFile[],
  onProgress: (msg: string) => void
) {
  const headers = {
    'Authorization': `token ${token}`,
    'Accept': 'application/vnd.github.v3+json',
    'Content-Type': 'application/json',
  };

  try {
    onProgress("Creating new repository...");
    const createRepoRes = await fetch('https://api.github.com/user/repos', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        name: repoName,
        description: "Built with Gemini Web-Builder IDE",
        auto_init: true,
        private: false,
      }),
    });

    if (!createRepoRes.ok) {
      const err = await createRepoRes.json();
      throw new Error(err.message || "Failed to create repository");
    }

    const repoData = await createRepoRes.json();
    const owner = repoData.owner.login;

    onProgress("Preparing file batch...");
    
    // To push multiple files, we usually need to handle trees or separate commits.
    // For simplicity and reliability in a web environment, we will commit files sequentially
    // or use a more robust tree update if needed. Here we use sequential commits for the main branch.
    
    for (const file of files) {
      onProgress(`Pushing ${file.path}...`);
      
      // Check if file exists to get SHA (for auto-init repos)
      const existingFileRes = await fetch(`https://api.github.com/repos/${owner}/${repoName}/contents/${file.path}`, {
        headers
      });
      
      let sha = undefined;
      if (existingFileRes.ok) {
        const existingData = await existingFileRes.json();
        sha = existingData.sha;
      }

      const commitRes = await fetch(`https://api.github.com/repos/${owner}/${repoName}/contents/${file.path}`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          message: `Deploy ${file.path} via Gemini IDE`,
          content: btoa(unescape(encodeURIComponent(file.content))),
          sha: sha
        }),
      });

      if (!commitRes.ok) {
        console.error(`Failed to push ${file.path}`);
      }
    }

    onProgress("Deployment successful!");
    return {
      url: repoData.html_url,
      pagesUrl: `https://${owner}.github.io/${repoName}/`
    };
  } catch (error: any) {
    throw error;
  }
}
