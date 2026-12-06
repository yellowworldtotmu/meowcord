export declare const DomainConnection: {
    normalize(domain: string): string | undefined;
    proof(user_id: string, domain: string): string;
    verify(domain: string, proof: string): Promise<boolean>;
};
//# sourceMappingURL=domainConnection.d.ts.map