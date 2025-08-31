// src/services/githubService.ts

const GITHUB_API_URL = 'https://api.github.com';

interface RepoFile {
    path: string;
    content: string;
}

async function fetchFileContent(url: string): Promise<string> {
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`Failed to fetch file content from ${url}`);
    }
    return response.text();
}

async function fetchRepoTree(owner: string, repo: string, path: string = ''): Promise<RepoFile[]> {
    const url = `${GITHUB_API_URL}/repos/${owner}/${repo}/contents/${path}`;
    const response = await fetch(url);

    if (!response.ok) {
        // Handle rate limiting or private repos gracefully
        if (response.status === 403) {
            const rateLimitReset = response.headers.get('X-RateLimit-Reset');
            const resetDate = rateLimitReset ? new Date(parseInt(rateLimitReset) * 1000) : null;
            console.error(`GitHub API rate limit exceeded. Resets at ${resetDate?.toLocaleTimeString()}`);
            throw new Error(`GitHub API rate limit exceeded. Please wait and try again.`);
        }
        throw new Error(`Failed to fetch repository contents from ${url}. Status: ${response.status}`);
    }

    const contents = await response.json();
    let files: RepoFile[] = [];

    // To avoid fetching excessively large repositories, let's add a file limit.
    const FILE_LIMIT = 100;

    for (const item of contents) {
        if (files.length >= FILE_LIMIT) {
            console.warn(`File limit of ${FILE_LIMIT} reached. Halting fetch.`);
            break;
        }

        if (item.type === 'file') {
            // Add some basic filtering for common large or binary files
            const excludedExtensions = ['.lock', '.ico', '.png', '.jpg', '.jpeg', '.gif', '.svg'];
            const excludedFiles = ['package-lock.json', 'yarn.lock', 'bun.lockb'];
            const extension = `.${item.name.split('.').pop()}`;

            if (item.download_url && !excludedExtensions.includes(extension) && !excludedFiles.includes(item.name)) {
                try {
                    const content = await fetchFileContent(item.download_url);
                    files.push({ path: item.path, content });
                } catch (error) {
                    console.warn(`Skipping file ${item.path} due to fetch error:`, error);
                }
            }
        } else if (item.type === 'dir') {
            const subFiles = await fetchRepoTree(owner, repo, item.path);
            files = files.concat(subFiles);
        }
    }

    return files;
}

export async function fetchRepoContents(owner: string, repo: string): Promise<string> {
    const files = await fetchRepoTree(owner, repo);

    if (files.length === 0) {
        return "";
    }

    // Concatenate all file contents into a single string for analysis
    const combinedContent = files.map(file =>
        `// --- File: ${file.path} ---\n\n${file.content}`
    ).join('\n\n');

    return combinedContent;
}
